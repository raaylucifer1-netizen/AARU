"""Supabase Auth routes: Google OAuth PKCE, Email/Password, Magic Link OTP, Session Cookies, and Logout."""

import base64
import hashlib
from pathlib import Path
import secrets
from typing import Any, Dict, Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
import httpx

from ..schemas import EmailAuthRequest, MagicLinkRequest, SessionCookieRequest
from ..security import (
    ACCESS_COOKIE_NAME,
    AUTH_NEXT_COOKIE,
    PKCE_VERIFIER_COOKIE,
    AuthenticatedUser,
    clear_session_cookies,
    decode_supabase_token,
    fetch_profile_row,
    get_env,
    get_optional_session_user,
    get_supabase_publishable_key,
    get_supabase_service_key,
    get_supabase_url,
    is_production,
    refresh_supabase_session,
    require_authenticated_user,
    sanitize_next_path,
    set_session_cookies,
)

router = APIRouter()
TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


def _corporate_home_url() -> str:
    frontend = get_env("FRONTEND_URL")
    if frontend:
        first = frontend.split(",")[0].strip().rstrip("/")
        if first and not first.startswith("http://localhost:8000"):
            return first
    return "https://aaru-india.vercel.app"


def _ensure_supabase_client_config() -> tuple[str, str]:
    supabase_url = get_supabase_url()
    publishable_key = get_supabase_publishable_key()
    if not supabase_url or not publishable_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase Auth credentials are not configured.",
        )
    return supabase_url, publishable_key


async def _fetch_user_account_bundle(user: AuthenticatedUser) -> Dict[str, Any]:
    """Load profile, subscription, and usage credits cleanly (RLS or service_role)."""
    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    publishable_key = get_supabase_publishable_key()

    profile = await fetch_profile_row(user.user_id, access_token=user.access_token)
    subscription: Dict[str, Any] = {"plan_tier": "free", "status": "active", "provider": "manual"}
    credits: Dict[str, Any] = {
        "simulations_remaining": 2,
        "interviews_remaining": 10,
        "focus_groups_remaining": 1,
    }

    if not supabase_url:
        return {
            "profile": profile or {
                "id": user.user_id,
                "email": user.email,
                "full_name": user.full_name,
                "avatar_url": user.avatar_url,
                "system_role": user.system_role,
            },
            "subscription": subscription,
            "credits": credits,
        }

    if service_key:
        headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}
    elif user.access_token and publishable_key:
        headers = {"apikey": publishable_key, "Authorization": f"Bearer {user.access_token}"}
    else:
        return {"profile": profile or {}, "subscription": subscription, "credits": credits}

    async with httpx.AsyncClient(timeout=8.0) as client:
        sub_resp = await client.get(
            f"{supabase_url}/rest/v1/user_subscriptions",
            headers=headers,
            params={"user_id": f"eq.{user.user_id}", "select": "*"},
        )
        cred_resp = await client.get(
            f"{supabase_url}/rest/v1/usage_credits",
            headers=headers,
            params={"user_id": f"eq.{user.user_id}", "select": "*"},
        )

    if sub_resp.status_code == 200:
        rows = sub_resp.json()
        if isinstance(rows, list) and rows:
            subscription = rows[0]
    if cred_resp.status_code == 200:
        rows = cred_resp.json()
        if isinstance(rows, list) and rows:
            credits = rows[0]

    return {
        "profile": profile or {
            "id": user.user_id,
            "email": user.email,
            "full_name": user.full_name,
            "avatar_url": user.avatar_url,
            "system_role": user.system_role,
        },
        "subscription": subscription,
        "credits": credits,
    }


@router.get("/login", response_class=HTMLResponse, include_in_schema=False)
async def login_page(
    request: Request,
    response: Response,
    next: Optional[str] = None,
    error: Optional[str] = None,
    message: Optional[str] = None,
):
    """Render Obsidian login & sign-up experience; redirect authenticated sessions directly."""
    safe_next = sanitize_next_path(next, "/studio")
    existing_user = await get_optional_session_user(request, response)
    if existing_user is not None:
        return RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)

    return templates.TemplateResponse(
        request=request,
        name="login.html",
        context={
            "page_title": "Sign In | AARU India Studio",
            "next_path": safe_next,
            "error_message": error,
            "status_message": message,
            "corporate_home": _corporate_home_url(),
            "google_enabled": bool(get_supabase_url() and get_supabase_publishable_key()),
        },
    )


@router.get("/auth/google", include_in_schema=False)
async def google_oauth_start(request: Request, next: Optional[str] = "/studio"):
    """Initiate Supabase Google OAuth 2.0 PKCE flow with HttpOnly code_verifier."""
    supabase_url, _ = _ensure_supabase_client_config()
    safe_next = sanitize_next_path(next, "/studio")

    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("utf-8")).digest()).decode("utf-8").rstrip("=")
    callback_url = f"{str(request.base_url).rstrip('/')}/auth/callback"

    authorize_url = (
        f"{supabase_url}/auth/v1/authorize"
        f"?provider=google"
        f"&redirect_to={quote(callback_url, safe='')}"
        f"&code_challenge={challenge}"
        f"&code_challenge_method=s256"
    )

    resp = RedirectResponse(url=authorize_url, status_code=status.HTTP_302_FOUND)
    secure_flag = is_production()
    resp.set_cookie(PKCE_VERIFIER_COOKIE, verifier, httponly=True, secure=secure_flag, samesite="lax", max_age=600, path="/")
    resp.set_cookie(AUTH_NEXT_COOKIE, safe_next, httponly=True, secure=secure_flag, samesite="lax", max_age=600, path="/")
    return resp


async def _verify_otp_token_hash(token_hash: str, otp_type: str) -> Dict[str, Any]:
    supabase_url, publishable_key = _ensure_supabase_client_config()
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            f"{supabase_url}/auth/v1/verify",
            headers={"apikey": publishable_key, "Content-Type": "application/json"},
            json={"token_hash": token_hash, "type": otp_type},
        )
    if resp.status_code != 200:
        detail = resp.json().get("error_description") or resp.json().get("msg") or "Verification link expired or invalid."
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(detail))
    return resp.json()


@router.get("/auth/callback", include_in_schema=False)
async def auth_callback(
    request: Request,
    code: Optional[str] = None,
    token_hash: Optional[str] = None,
    type: Optional[str] = None,
    next: Optional[str] = None,
    error: Optional[str] = None,
    error_description: Optional[str] = None,
):
    """Handle Google OAuth PKCE code exchange, Email OTP links, or hash-fragment session fallback."""
    safe_next = sanitize_next_path(next or request.cookies.get(AUTH_NEXT_COOKIE), "/studio")

    if error:
        desc = error_description or error
        return RedirectResponse(
            url=f"/login?next={quote(safe_next, safe='')}&error={quote(desc, safe='')}",
            status_code=status.HTTP_302_FOUND,
        )

    if code:
        supabase_url, publishable_key = _ensure_supabase_client_config()
        verifier = request.cookies.get(PKCE_VERIFIER_COOKIE)
        if not verifier:
            return RedirectResponse(
                url=f"/login?next={quote(safe_next, safe='')}&error={quote('OAuth session expired. Please try Google Sign-In again.', safe='')}",
                status_code=status.HTTP_302_FOUND,
            )

        async with httpx.AsyncClient(timeout=10.0) as client:
            token_resp = await client.post(
                f"{supabase_url}/auth/v1/token",
                params={"grant_type": "pkce"},
                headers={"apikey": publishable_key, "Content-Type": "application/json"},
                json={"auth_code": code, "code_verifier": verifier},
            )
        if token_resp.status_code != 200:
            err_msg = "Failed to exchange Google OAuth code."
            try:
                body = token_resp.json()
                err_msg = body.get("error_description") or body.get("msg") or err_msg
            except Exception:
                pass
            return RedirectResponse(
                url=f"/login?next={quote(safe_next, safe='')}&error={quote(err_msg, safe='')}",
                status_code=status.HTTP_302_FOUND,
            )

        payload = token_resp.json()
        access_token = payload.get("access_token")
        if not access_token:
            return RedirectResponse(
                url=f"/login?next={quote(safe_next, safe='')}&error={quote('Missing access token from Supabase.', safe='')}",
                status_code=status.HTTP_302_FOUND,
            )

        await decode_supabase_token(str(access_token))
        redirect_resp = RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)
        redirect_resp.delete_cookie(PKCE_VERIFIER_COOKIE, path="/")
        redirect_resp.delete_cookie(AUTH_NEXT_COOKIE, path="/")
        set_session_cookies(
            redirect_resp,
            access_token=str(access_token),
            refresh_token=payload.get("refresh_token"),
            expires_in=int(payload.get("expires_in", 3600)),
        )
        return redirect_resp

    if token_hash and type:
        payload = await _verify_otp_token_hash(token_hash, type)
        access_token = payload.get("access_token")
        if access_token:
            await decode_supabase_token(str(access_token))
            redirect_resp = RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)
            redirect_resp.delete_cookie(AUTH_NEXT_COOKIE, path="/")
            set_session_cookies(
                redirect_resp,
                access_token=str(access_token),
                refresh_token=payload.get("refresh_token"),
                expires_in=int(payload.get("expires_in", 3600)),
            )
            return redirect_resp

    return templates.TemplateResponse(
        request=request,
        name="auth_hash_callback.html",
        context={"next_path": safe_next},
    )


@router.get("/auth/confirm", include_in_schema=False)
async def auth_confirm_otp(
    token_hash: Optional[str] = None,
    type: Optional[str] = "email",
    next: Optional[str] = "/studio",
):
    """Server-side confirmation endpoint for Email OTP / Magic Link / Signup tokens."""
    safe_next = sanitize_next_path(next, "/studio")
    if not token_hash or not type:
        return RedirectResponse(
            url=f"/login?error={quote('Invalid confirmation link parameters.', safe='')}",
            status_code=status.HTTP_302_FOUND,
        )
    try:
        payload = await _verify_otp_token_hash(token_hash, type)
    except HTTPException as exc:
        return RedirectResponse(
            url=f"/login?error={quote(str(exc.detail), safe='')}",
            status_code=status.HTTP_302_FOUND,
        )

    access_token = payload.get("access_token")
    if not access_token:
        return RedirectResponse(
            url=f"/login?message={quote('Email confirmed. You can now sign in.', safe='')}",
            status_code=status.HTTP_302_FOUND,
        )

    await decode_supabase_token(str(access_token))
    resp = RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)
    set_session_cookies(
        resp,
        access_token=str(access_token),
        refresh_token=payload.get("refresh_token"),
        expires_in=int(payload.get("expires_in", 3600)),
    )
    return resp


@router.post("/auth/login")
async def email_password_login(body: EmailAuthRequest):
    """Sign in via Supabase Email + Password and issue HttpOnly session cookies."""
    supabase_url, publishable_key = _ensure_supabase_client_config()
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            f"{supabase_url}/auth/v1/token",
            params={"grant_type": "password"},
            headers={"apikey": publishable_key, "Content-Type": "application/json"},
            json={"email": body.email.strip().lower(), "password": body.password},
        )
    data = resp.json()
    if resp.status_code != 200 or not data.get("access_token"):
        err = data.get("error_description") or data.get("msg") or "Invalid email or password."
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(err))

    user = await decode_supabase_token(str(data["access_token"]))
    profile = await fetch_profile_row(user.user_id, access_token=user.access_token)
    if profile and bool(profile.get("is_suspended", False)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended.")

    out = JSONResponse({"ok": True, "user_id": user.user_id, "email": user.email})
    set_session_cookies(
        out,
        access_token=str(data["access_token"]),
        refresh_token=data.get("refresh_token"),
        expires_in=int(data.get("expires_in", 3600)),
    )
    return out


@router.post("/auth/signup")
async def email_password_signup(request: Request, body: EmailAuthRequest):
    """Create account via Supabase Email + Password; auto-signs in or dispatches confirmation link."""
    supabase_url, publishable_key = _ensure_supabase_client_config()
    callback_url = f"{str(request.base_url).rstrip('/')}/auth/callback"
    signup_payload: Dict[str, Any] = {
        "email": body.email.strip().lower(),
        "password": body.password,
        "options": {
            "email_redirect_to": callback_url,
            "data": {"full_name": body.full_name.strip()} if body.full_name else {},
        },
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            f"{supabase_url}/auth/v1/signup",
            headers={"apikey": publishable_key, "Content-Type": "application/json"},
            json=signup_payload,
        )
    data = resp.json()
    if resp.status_code >= 400:
        err = data.get("error_description") or data.get("msg") or "Unable to create account."
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))

    access_token = data.get("access_token")
    if access_token:
        user = await decode_supabase_token(str(access_token))
        out = JSONResponse({"ok": True, "requires_confirmation": False, "user_id": user.user_id})
        set_session_cookies(
            out,
            access_token=str(access_token),
            refresh_token=data.get("refresh_token"),
            expires_in=int(data.get("expires_in", 3600)),
        )
        return out

    return JSONResponse(
        {
            "ok": True,
            "requires_confirmation": True,
            "message": "Confirmation link sent to your email. Click the link to activate your Studio workspace.",
        }
    )


@router.post("/auth/magic-link")
async def send_magic_link(request: Request, body: MagicLinkRequest):
    """Send passwordless Magic Link / OTP to user's email."""
    supabase_url, publishable_key = _ensure_supabase_client_config()
    safe_next = sanitize_next_path(body.next_path, "/studio")
    callback_url = f"{str(request.base_url).rstrip('/')}/auth/callback?next={quote(safe_next, safe='')}"

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            f"{supabase_url}/auth/v1/otp",
            headers={"apikey": publishable_key, "Content-Type": "application/json"},
            json={
                "email": body.email.strip().lower(),
                "create_user": True,
                "options": {"email_redirect_to": callback_url},
            },
        )
    if resp.status_code >= 400:
        data = resp.json()
        err = data.get("error_description") or data.get("msg") or "Failed to send magic link."
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))

    return {"ok": True, "message": "Magic sign-in link sent. Check your inbox."}


@router.post("/auth/session")
async def establish_session_cookie(body: SessionCookieRequest):
    """Verify Supabase access_token via JWKS/Auth before persisting HttpOnly cookies."""
    user = await decode_supabase_token(body.access_token)
    profile = await fetch_profile_row(user.user_id, access_token=user.access_token)
    if profile and bool(profile.get("is_suspended", False)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended.")

    out = JSONResponse({"ok": True, "user_id": user.user_id, "email": user.email})
    set_session_cookies(
        out,
        access_token=body.access_token,
        refresh_token=body.refresh_token,
        expires_in=body.expires_in,
    )
    return out


@router.post("/auth/refresh")
async def refresh_session(request: Request):
    """Refresh expired access_token cleanly from HttpOnly refresh cookie."""
    refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh token.")
    refreshed = await refresh_supabase_session(refresh_token)
    if not refreshed or not refreshed.get("access_token"):
        out = JSONResponse({"ok": False, "detail": "Session expired."}, status_code=status.HTTP_401_UNAUTHORIZED)
        clear_session_cookies(out)
        return out

    out = JSONResponse({"ok": True})
    set_session_cookies(
        out,
        access_token=str(refreshed["access_token"]),
        refresh_token=refreshed.get("refresh_token"),
        expires_in=int(refreshed.get("expires_in", 3600)),
    )
    return out


async def _revoke_and_clear_session(request: Request) -> RedirectResponse:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    supabase_url = get_supabase_url()
    publishable_key = get_supabase_publishable_key()
    if token and supabase_url and publishable_key:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                await client.post(
                    f"{supabase_url}/auth/v1/logout",
                    headers={"Authorization": f"Bearer {token}", "apikey": publishable_key},
                )
        except Exception:
            pass
    resp = RedirectResponse(url="/login?message=Signed%20out%20cleanly.", status_code=status.HTTP_302_FOUND)
    clear_session_cookies(resp)
    return resp


@router.post("/auth/logout", include_in_schema=False)
async def logout_post(request: Request):
    return await _revoke_and_clear_session(request)


@router.get("/logout", include_in_schema=False)
async def logout_get(request: Request):
    return await _revoke_and_clear_session(request)


@router.get("/api/auth/me")
async def auth_me(user: AuthenticatedUser = Depends(require_authenticated_user)):
    """Protected endpoint returning verified user identity, profile, plan tier, and credit quota."""
    bundle = await _fetch_user_account_bundle(user)
    return {
        "user": {
            "id": user.user_id,
            "email": user.email,
            "system_role": user.system_role,
            "is_founder": user.system_role == "founder_admin",
        },
        "profile": bundle["profile"],
        "subscription": bundle["subscription"],
        "credits": bundle["credits"],
    }
