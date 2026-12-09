"""Authentication, Supabase JWKS/JWT verification, HttpOnly cookie sessions, and RLS/credit enforcement."""

from dataclasses import dataclass
from functools import lru_cache
import hmac
import logging
import os
from pathlib import Path
import re
from typing import Any, Dict, Optional
import uuid

from fastapi import Depends, Header, HTTPException, Request, Response, status
import httpx
import jwt
from jwt import PyJWKClient

logger = logging.getLogger("aaru.security")

ACCESS_COOKIE_NAME = "aaru_access_token"
REFRESH_COOKIE_NAME = "aaru_refresh_token"
PKCE_VERIFIER_COOKIE = "aaru_pkce_verifier"
AUTH_NEXT_COOKIE = "aaru_auth_next"

_DASHBOARD_REF_RE = re.compile(r"supabase\.com/dashboard/project/([a-z0-9]{20})")


def _load_root_env() -> None:
    """Populate unset environment variables from backend/.env or project root .env."""
    backend_dir = Path(__file__).resolve().parent
    root_dir = backend_dir.parent
    for env_path in (backend_dir / ".env", root_dir / ".env"):
        if not env_path.is_file():
            continue
        for raw in env_path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_root_env()


def get_env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


def normalize_supabase_url(raw_url: str) -> str:
    """Normalize dashboard URL mistakes into https://<project-ref>.supabase.co."""
    cleaned = raw_url.strip().strip('"').strip("'").rstrip("/")
    if not cleaned:
        return ""
    match = _DASHBOARD_REF_RE.search(cleaned)
    if match:
        normalized = f"https://{match.group(1)}.supabase.co"
        logger.warning("Normalized SUPABASE_URL from dashboard path to %s", normalized)
        return normalized
    return cleaned


def get_supabase_url() -> str:
    return normalize_supabase_url(get_env("SUPABASE_URL"))


def get_supabase_publishable_key() -> str:
    """Return modern sb_publishable_ key or legacy anon key for client/Auth API requests."""
    return get_env("SUPABASE_PUBLISHABLE_KEY") or get_env("SUPABASE_ANON_KEY")


def get_supabase_service_key() -> str:
    """Return secret / service_role key for strictly server-side admin/RPC calls."""
    return get_env("SUPABASE_SECRET_KEY") or get_env("SUPABASE_SERVICE_ROLE_KEY")


def is_production() -> bool:
    return get_env("ENVIRONMENT", "development").lower() == "production"


def sanitize_next_path(next_path: Optional[str], default: str = "/studio") -> str:
    """Allow only safe relative app paths to prevent open redirects."""
    if not next_path:
        return default
    candidate = next_path.strip()
    if not candidate.startswith("/") or candidate.startswith("//") or "\\" in candidate:
        return default
    return candidate


@lru_cache(maxsize=4)
def _get_jwks_client(jwks_url: str, api_key: str) -> PyJWKClient:
    headers = {"apikey": api_key} if api_key else None
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=3600, headers=headers)


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: str
    system_role: str = "user"
    is_suspended: bool = False
    full_name: str = ""
    avatar_url: str = ""
    access_token: str = ""


def _allowed_origin_prefixes(request: Optional[Request] = None) -> set[str]:
    allowed = {
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:8501",
        "http://127.0.0.1:8501",
        "https://aaru-india.vercel.app",
    }
    frontend_url = get_env("FRONTEND_URL")
    if frontend_url:
        for origin in frontend_url.split(","):
            cleaned = origin.strip().rstrip("/")
            if cleaned:
                allowed.add(cleaned)
    if request is not None:
        allowed.add(str(request.base_url).rstrip("/"))
    return allowed


def _is_same_origin_browser_request(request: Request) -> bool:
    """Validate Origin/Referer on mutating cookie-authenticated browser requests (CSRF defense)."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return True
    origin = (request.headers.get("origin") or "").rstrip("/")
    referer = request.headers.get("referer") or ""
    allowed = _allowed_origin_prefixes(request)
    if origin:
        return origin in allowed
    if referer:
        return any(referer.startswith(prefix) for prefix in allowed)
    # Non-browser clients without Origin/Referer cannot rely on cookie CSRF bypass;
    # they must send X-Internal-Secret or Bearer token.
    return False


def verify_internal_secret(
    request: Request,
    x_internal_secret: Optional[str] = Header(default=None, alias="X-Internal-Secret"),
) -> None:
    """
    Protect backend API routes:
    - If X-Internal-Secret is supplied, it must match INTERNAL_API_SECRET.
    - Same-origin browser requests carrying an HttpOnly Supabase session cookie are permitted
      when CSRF origin checks pass (so secrets never ship to browser JS).
    - Direct Bearer-only API requests require X-Internal-Secret whenever INTERNAL_API_SECRET is set.
    """
    expected = get_env("INTERNAL_API_SECRET")
    env_mode = get_env("ENVIRONMENT", "development").lower()

    if x_internal_secret is not None:
        if not expected:
            return
        if not hmac.compare_digest(x_internal_secret, expected):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid X-Internal-Secret header.",
            )
        return

    has_cookie_session = bool(request.cookies.get(ACCESS_COOKIE_NAME) or request.cookies.get(REFRESH_COOKIE_NAME))
    if has_cookie_session and _is_same_origin_browser_request(request):
        return

    if not expected:
        if env_mode == "production":
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Server misconfiguration: INTERNAL_API_SECRET is not set.",
            )
        return

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or missing X-Internal-Secret header.",
    )


async def decode_supabase_token(token: str) -> AuthenticatedUser:
    """
    Verify a Supabase access token cleanly:
    1. Asymmetric JWKS (ES256 / RS256 / EdDSA) via `{SUPABASE_URL}/auth/v1/.well-known/jwks.json`
    2. Symmetric HS256 when `SUPABASE_JWT_SECRET` is configured
    3. Fallback to Supabase Auth `/auth/v1/user`
    """
    supabase_url = get_supabase_url()
    supabase_key = get_supabase_publishable_key() or get_supabase_service_key()
    jwt_secret = get_env("SUPABASE_JWT_SECRET")

    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get("alg", "")).upper()
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Malformed access token: {exc}",
        ) from exc

    # 1. Preferred asymmetric JWKS verification (cached EC/RSA public keys, 0ms per request)
    if alg in ("ES256", "ES384", "RS256", "RS384", "RS512", "EDDSA") and supabase_url:
        jwks_url = f"{supabase_url}/auth/v1/.well-known/jwks.json"
        try:
            jwks_client = _get_jwks_client(jwks_url, supabase_key)
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
                issuer=f"{supabase_url}/auth/v1",
            )
            sub = payload.get("sub")
            if not sub:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="JWT missing subject.")
            user_meta = payload.get("user_metadata") or {}
            return AuthenticatedUser(
                user_id=str(sub),
                email=str(payload.get("email", "")),
                system_role="user",
                full_name=str(user_meta.get("full_name") or user_meta.get("name") or ""),
                avatar_url=str(user_meta.get("avatar_url") or user_meta.get("picture") or ""),
                access_token=token,
            )
        except jwt.PyJWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid or expired session JWT: {exc}",
            ) from exc
        except Exception as exc:
            logger.warning("JWKS local verification failed, falling back to Auth API: %s", exc)

    # 2. Legacy symmetric HS256 JWT secret
    if alg == "HS256" and jwt_secret:
        try:
            payload = jwt.decode(
                token,
                jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
            sub = payload.get("sub")
            if not sub:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="JWT missing subject.")
            user_meta = payload.get("user_metadata") or {}
            return AuthenticatedUser(
                user_id=str(sub),
                email=str(payload.get("email", "")),
                system_role="user",
                full_name=str(user_meta.get("full_name") or user_meta.get("name") or ""),
                avatar_url=str(user_meta.get("avatar_url") or user_meta.get("picture") or ""),
                access_token=token,
            )
        except jwt.PyJWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid or expired JWT: {exc}",
            ) from exc

    # 3. Direct Supabase Auth /user validation fallback
    if supabase_url and supabase_key:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={"Authorization": f"Bearer {token}", "apikey": supabase_key},
            )
        if resp.status_code != 200:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Supabase session token.")
        data = resp.json()
        user_meta = data.get("user_metadata") or {}
        return AuthenticatedUser(
            user_id=str(data["id"]),
            email=str(data.get("email", "")),
            system_role="user",
            full_name=str(user_meta.get("full_name") or user_meta.get("name") or ""),
            avatar_url=str(user_meta.get("avatar_url") or user_meta.get("picture") or ""),
            access_token=token,
        )

    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Supabase authentication is not configured (set SUPABASE_URL and SUPABASE_ANON_KEY).",
    )


async def fetch_profile_row(user_id: str, access_token: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """
    Fetch user's profile row from Supabase `public.profiles`.
    Always use database row for `system_role` and `is_suspended` (never trust `user_metadata`).
    """
    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    publishable_key = get_supabase_publishable_key()
    if not supabase_url:
        return None

    try:
        uuid.UUID(user_id)
    except ValueError:
        return None

    if service_key:
        headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}
    elif access_token and publishable_key:
        headers = {"apikey": publishable_key, "Authorization": f"Bearer {access_token}"}
    else:
        return None

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get(
            f"{supabase_url}/rest/v1/profiles",
            headers=headers,
            params={"id": f"eq.{user_id}", "select": "*"},
        )
    if resp.status_code == 200:
        rows = resp.json()
        if isinstance(rows, list) and rows:
            return rows[0]
    return None


async def refresh_supabase_session(refresh_token: str) -> Optional[Dict[str, Any]]:
    """Exchange a Supabase refresh token for a fresh access_token + refresh_token pair."""
    supabase_url = get_supabase_url()
    supabase_key = get_supabase_publishable_key()
    if not supabase_url or not supabase_key or not refresh_token:
        return None

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.post(
            f"{supabase_url}/auth/v1/token",
            params={"grant_type": "refresh_token"},
            headers={"apikey": supabase_key, "Content-Type": "application/json"},
            json={"refresh_token": refresh_token},
        )
    if resp.status_code == 200:
        return resp.json()
    return None


def set_session_cookies(
    response: Response,
    access_token: str,
    refresh_token: Optional[str] = None,
    expires_in: int = 3600,
) -> None:
    """Persist Supabase tokens in HttpOnly cookies cleanly."""
    secure_flag = is_production()
    max_age = max(60, int(expires_in))
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=secure_flag,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    if refresh_token:
        response.set_cookie(
            key=REFRESH_COOKIE_NAME,
            value=refresh_token,
            httponly=True,
            secure=secure_flag,
            samesite="lax",
            max_age=60 * 60 * 24 * 30,
            path="/",
        )


def clear_session_cookies(response: Response) -> None:
    for name in (ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME, PKCE_VERIFIER_COOKIE, AUTH_NEXT_COOKIE):
        response.delete_cookie(key=name, path="/")


async def verify_supabase_jwt(
    request: Request,
    response: Response,
    authorization: Optional[str] = Header(default=None, alias="Authorization"),
    x_dev_user_id: Optional[str] = Header(default=None, alias="X-Dev-User-Id"),
) -> AuthenticatedUser:
    """Verify caller identity via Bearer token or HttpOnly session cookie (auto-refreshing if expired)."""
    allow_dev_bypass = get_env("ALLOW_DEV_BYPASS", "false").lower() == "true"
    token: Optional[str] = None

    if authorization:
        parts = authorization.split(" ", 1)
        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authorization header must use Bearer scheme.",
            )
        token = parts[1].strip()
    else:
        token = request.cookies.get(ACCESS_COOKIE_NAME)

    if not token:
        refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
        if refresh_token:
            refreshed = await refresh_supabase_session(refresh_token)
            if refreshed and refreshed.get("access_token"):
                token = str(refreshed["access_token"])
                set_session_cookies(
                    response,
                    access_token=token,
                    refresh_token=refreshed.get("refresh_token"),
                    expires_in=int(refreshed.get("expires_in", 3600)),
                )

    if not token:
        if not is_production() and allow_dev_bypass and x_dev_user_id:
            return AuthenticatedUser(user_id=x_dev_user_id, email="dev@localhost", system_role="user")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Sign in to continue.",
        )

    try:
        user = await decode_supabase_token(token)
    except HTTPException as exc:
        refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
        if not authorization and refresh_token:
            refreshed = await refresh_supabase_session(refresh_token)
            if refreshed and refreshed.get("access_token"):
                new_token = str(refreshed["access_token"])
                set_session_cookies(
                    response,
                    access_token=new_token,
                    refresh_token=refreshed.get("refresh_token"),
                    expires_in=int(refreshed.get("expires_in", 3600)),
                )
                user = await decode_supabase_token(new_token)
            else:
                raise exc
        else:
            raise exc

    # Enrich authoritative system_role & suspension flag from Postgres profiles table (NOT user_metadata)
    profile = await fetch_profile_row(user.user_id, access_token=user.access_token)
    if profile:
        if bool(profile.get("is_suspended", False)):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is suspended. Contact founders@aaru.in.",
            )
        user = AuthenticatedUser(
            user_id=user.user_id,
            email=str(profile.get("email") or user.email),
            system_role=str(profile.get("system_role") or "user"),
            is_suspended=False,
            full_name=str(profile.get("full_name") or user.full_name),
            avatar_url=str(profile.get("avatar_url") or user.avatar_url),
            access_token=user.access_token,
        )

    return user


async def get_optional_session_user(request: Request, response: Response) -> Optional[AuthenticatedUser]:
    """Return AuthenticatedUser if valid session cookie exists; otherwise None without throwing."""
    try:
        if not (request.cookies.get(ACCESS_COOKIE_NAME) or request.cookies.get(REFRESH_COOKIE_NAME)):
            return None
        return await verify_supabase_jwt(request=request, response=response, authorization=None, x_dev_user_id=None)
    except HTTPException:
        return None


async def require_authenticated_user(
    _: None = Depends(verify_internal_secret),
    user: AuthenticatedUser = Depends(verify_supabase_jwt),
) -> AuthenticatedUser:
    """Combined dependency verifying internal BFF secret (or same-origin cookie) and Supabase JWT."""
    return user


FOUNDER_EMAILS = frozenset({
    "raaylucifer1@gmail.com",
    "kumarikashish627@gmail.com",
})


async def require_founder_admin(
    user: AuthenticatedUser = Depends(require_authenticated_user),
) -> AuthenticatedUser:
    """Strictly require database-verified founder_admin role AND explicit founder email allowlist."""
    if (
        user.system_role != "founder_admin"
        or user.is_suspended
        or user.email.strip().lower() not in FOUNDER_EMAILS
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Founders Admin privileges required.",
        )
    return user


async def consume_user_credit(user_id: str, credit_type: str) -> Optional[int]:
    """
    Atomically verify suspension status and deduct 1 usage credit in Supabase.
    Returns remaining credits, or None when running in local dev without Supabase service key.
    """
    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    if not supabase_url or not service_key:
        if is_production():
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Supabase service credentials required in production.",
            )
        return None

    try:
        uuid.UUID(user_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid user UUID.") from exc

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.post(
            f"{supabase_url}/rest/v1/rpc/consume_credit",
            headers=headers,
            json={"p_user_id": user_id, "p_credit_type": credit_type},
        )

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to verify usage credits with database.",
        )

    result = resp.json()
    if not result.get("ok"):
        err = result.get("error", "credit_check_failed")
        if err == "account_suspended":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended.")
        if err == "insufficient_credits":
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=f"Insufficient {credit_type} credits. Upgrade your subscription plan.",
            )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Credit error: {err}")

    return int(result["remaining"])


async def persist_private_record(table: str, payload: Dict[str, Any]) -> Optional[str]:
    """Insert an owner-scoped record into Supabase using the service role key."""
    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    if not supabase_url or not service_key:
        return None

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(f"{supabase_url}/rest/v1/{table}", headers=headers, json=payload)
    if resp.status_code in (200, 201):
        rows = resp.json()
        if isinstance(rows, list) and rows:
            return str(rows[0].get("id"))
    return None
