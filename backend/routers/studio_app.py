"""Protected application routes (/studio, /profile, /admin) and Profile / Founders Admin APIs."""

from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import quote
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
import httpx

from ..schemas import AdminUserUpdateRequest, ProfileUpdateRequest
from ..security import (
    AuthenticatedUser,
    get_optional_session_user,
    get_supabase_publishable_key,
    get_supabase_service_key,
    get_supabase_url,
    persist_private_record,
    require_authenticated_user,
    require_founder_admin,
)
from .auth import _corporate_home_url, _fetch_user_account_bundle

router = APIRouter()
TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

INDUSTRIES = [
    "Food, Beverage & FMCG",
    "Beauty, Personal Care & Cosmetics",
    "Fashion, Apparel & Lifestyle",
    "Electronics & Consumer Technology",
    "Home Appliances & Kitchen",
    "Automotive & Mobility",
    "Healthcare, Medical & Pharmaceuticals",
    "Sports, Fitness & Outdoor",
    "Home Furnishing, Furniture & Decor",
    "Baby, Kids & Toys",
    "EdTech & E-Learning",
    "FinTech & Digital Payments",
    "Real Estate & Proptech",
    "SaaS & Enterprise Software",
    "Other / Emerging Category",
]


def _login_redirect_for(request: Request) -> RedirectResponse:
    target = request.url.path
    if request.url.query:
        target = f"{target}?{request.url.query}"
    return RedirectResponse(url=f"/login?next={quote(target, safe='')}", status_code=status.HTTP_302_FOUND)


def _supabase_headers(user: AuthenticatedUser, use_service_role: bool = False) -> Optional[Dict[str, str]]:
    service_key = get_supabase_service_key()
    publishable_key = get_supabase_publishable_key()
    if use_service_role and service_key:
        return {
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }
    if user.access_token and publishable_key:
        return {
            "apikey": publishable_key,
            "Authorization": f"Bearer {user.access_token}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }
    if service_key:
        return {
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }
    return None


@router.get("/studio", response_class=HTMLResponse, include_in_schema=False)
async def studio_workspace_page(
    request: Request,
    response: Response,
    nav: Optional[str] = "simulator",
    category: Optional[str] = None,
    sub: Optional[str] = None,
):
    """Protected AI Simulation Studio Workspace."""
    user = await get_optional_session_user(request, response)
    if user is None:
        return _login_redirect_for(request)
    if user.is_suspended:
        return templates.TemplateResponse(
            request=request,
            name="error.html",
            status_code=status.HTTP_403_FORBIDDEN,
            context={
                "code": 403,
                "title": "Workspace Suspended",
                "message": "Your AARU India workspace is currently suspended. Contact founders@aaru.in.",
            },
        )

    bundle = await _fetch_user_account_bundle(user)
    return templates.TemplateResponse(
        request=request,
        name="studio.html",
        context={
            "page_title": "Workspace Studio | AARU India",
            "active_page": "studio",
            "initial_nav": nav or "simulator",
            "prefill_category": category or "",
            "prefill_sub": sub or "",
            "user": user,
            "is_founder": user.system_role == "founder_admin",
            "profile": bundle["profile"],
            "subscription": bundle["subscription"],
            "credits": bundle["credits"],
            "industries": INDUSTRIES,
            "corporate_home": _corporate_home_url(),
        },
    )


@router.get("/profile", response_class=HTMLResponse, include_in_schema=False)
async def profile_page(request: Request, response: Response):
    """Protected User Profile & Subscription Quota page."""
    user = await get_optional_session_user(request, response)
    if user is None:
        return _login_redirect_for(request)

    bundle = await _fetch_user_account_bundle(user)
    return templates.TemplateResponse(
        request=request,
        name="profile.html",
        context={
            "page_title": "Account Profile | AARU India",
            "active_page": "profile",
            "user": user,
            "is_founder": user.system_role == "founder_admin",
            "profile": bundle["profile"],
            "subscription": bundle["subscription"],
            "credits": bundle["credits"],
            "industries": INDUSTRIES,
            "corporate_home": _corporate_home_url(),
        },
    )


@router.get("/admin", response_class=HTMLResponse, include_in_schema=False)
async def founder_admin_page(request: Request, response: Response):
    """Strictly Founder-Only Admin Console (database-verified system_role = founder_admin)."""
    user = await get_optional_session_user(request, response)
    if user is None:
        return _login_redirect_for(request)

    if user.system_role != "founder_admin" or user.is_suspended:
        return templates.TemplateResponse(
            request=request,
            name="error.html",
            status_code=status.HTTP_403_FORBIDDEN,
            context={
                "code": 403,
                "title": "Founders Only",
                "message": "Access denied. Only verified AARU India founder_admin accounts can access /admin.",
            },
        )

    bundle = await _fetch_user_account_bundle(user)
    return templates.TemplateResponse(
        request=request,
        name="admin.html",
        context={
            "page_title": "Founders Console | AARU India",
            "active_page": "admin",
            "user": user,
            "is_founder": True,
            "profile": bundle["profile"],
            "subscription": bundle["subscription"],
            "credits": bundle["credits"],
            "corporate_home": _corporate_home_url(),
        },
    )


@router.get("/api/profile")
async def get_profile(user: AuthenticatedUser = Depends(require_authenticated_user)):
    """Return authenticated user's profile, subscription, and remaining credits."""
    return await _fetch_user_account_bundle(user)


@router.patch("/api/profile")
async def update_profile(
    body: ProfileUpdateRequest,
    user: AuthenticatedUser = Depends(require_authenticated_user),
):
    """Update only safe profile fields; system_role & is_suspended remain strictly guarded."""
    supabase_url = get_supabase_url()
    headers = _supabase_headers(user, use_service_role=False)
    if not supabase_url or not headers:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase persistence is not configured.",
        )

    updates: Dict[str, Any] = {}
    if body.full_name is not None:
        updates["full_name"] = body.full_name.strip()
    if body.company_name is not None:
        updates["company_name"] = body.company_name.strip()
    if body.role_title is not None:
        updates["role_title"] = body.role_title.strip()
    if body.target_industry is not None:
        updates["target_industry"] = body.target_industry.strip()

    if not updates:
        return await _fetch_user_account_bundle(user)

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.patch(
            f"{supabase_url}/rest/v1/profiles",
            headers=headers,
            params={"id": f"eq.{user.user_id}"},
            json=updates,
        )
    if resp.status_code >= 400:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to update profile in Supabase.")

    await persist_private_record(
        "audit_logs",
        {"actor_id": user.user_id, "action": "profile.updated", "metadata": {"fields": sorted(updates.keys())}},
    )
    rows = resp.json()
    return {"ok": True, "profile": rows[0] if isinstance(rows, list) and rows else updates}


@router.get("/api/workspace/history")
async def workspace_history(user: AuthenticatedUser = Depends(require_authenticated_user)):
    """Return strictly caller-owned simulation, interview, and focus-group history (RLS enforced)."""
    supabase_url = get_supabase_url()
    headers = _supabase_headers(user, use_service_role=False)
    if not supabase_url or not headers:
        return {"simulations": [], "interviews": [], "focus_groups": []}

    async with httpx.AsyncClient(timeout=8.0) as client:
        sim_resp = await client.get(
            f"{supabase_url}/rest/v1/simulations",
            headers=headers,
            params={
                "user_id": f"eq.{user.user_id}",
                "select": "id,title,status,created_at,product_specs",
                "order": "created_at.desc",
                "limit": "15",
            },
        )
        chat_resp = await client.get(
            f"{supabase_url}/rest/v1/interview_chats",
            headers=headers,
            params={
                "user_id": f"eq.{user.user_id}",
                "select": "id,persona_profile,updated_at",
                "order": "updated_at.desc",
                "limit": "10",
            },
        )
        fg_resp = await client.get(
            f"{supabase_url}/rest/v1/focus_groups",
            headers=headers,
            params={
                "user_id": f"eq.{user.user_id}",
                "select": "id,config,created_at",
                "order": "created_at.desc",
                "limit": "10",
            },
        )

    return {
        "simulations": sim_resp.json() if sim_resp.status_code == 200 else [],
        "interviews": chat_resp.json() if chat_resp.status_code == 200 else [],
        "focus_groups": fg_resp.json() if fg_resp.status_code == 200 else [],
    }


@router.get("/api/admin/overview")
async def founder_admin_overview(admin: AuthenticatedUser = Depends(require_founder_admin)):
    """
    Founder-only aggregate telemetry endpoint.
    Privacy invariant: Returns account metadata, plan tiers, credit balances, and audit events ONLY —
    NEVER exposes any user's product_specs, pillar_outputs, interview messages, or focus group transcripts.
    """
    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    if not supabase_url or not service_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase service role not configured.")

    headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}
    async with httpx.AsyncClient(timeout=10.0) as client:
        telem_resp = await client.get(
            f"{supabase_url}/rest/v1/founder_workspace_telemetry",
            headers=headers,
            params={"select": "*", "order": "joined_at.desc", "limit": "100"},
        )
        sim_ids_resp = await client.get(
            f"{supabase_url}/rest/v1/simulations",
            headers=headers,
            params={"select": "user_id", "limit": "1000"},
        )
        chat_ids_resp = await client.get(
            f"{supabase_url}/rest/v1/interview_chats",
            headers=headers,
            params={"select": "user_id", "limit": "1000"},
        )
        fg_ids_resp = await client.get(
            f"{supabase_url}/rest/v1/focus_groups",
            headers=headers,
            params={"select": "user_id", "limit": "1000"},
        )
        logs_resp = await client.get(
            f"{supabase_url}/rest/v1/audit_logs",
            headers=headers,
            params={"select": "id,actor_id,action,metadata,created_at", "order": "created_at.desc", "limit": "40"},
        )

    users: List[Dict[str, Any]] = telem_resp.json() if telem_resp.status_code == 200 else []
    sim_counts: Dict[str, int] = {}
    chat_counts: Dict[str, int] = {}
    fg_counts: Dict[str, int] = {}

    if sim_ids_resp.status_code == 200:
        for row in sim_ids_resp.json():
            uid = str(row.get("user_id", ""))
            sim_counts[uid] = sim_counts.get(uid, 0) + 1
    if chat_ids_resp.status_code == 200:
        for row in chat_ids_resp.json():
            uid = str(row.get("user_id", ""))
            chat_counts[uid] = chat_counts.get(uid, 0) + 1
    if fg_ids_resp.status_code == 200:
        for row in fg_ids_resp.json():
            uid = str(row.get("user_id", ""))
            fg_counts[uid] = fg_counts.get(uid, 0) + 1

    for row in users:
        uid = str(row.get("user_id", ""))
        row["total_simulations"] = sim_counts.get(uid, 0)
        row["total_interviews"] = chat_counts.get(uid, 0)
        row["total_focus_groups"] = fg_counts.get(uid, 0)

    return {
        "founder": admin.email,
        "summary": {
            "total_users": len(users),
            "active_pro_or_enterprise": sum(1 for u in users if u.get("plan_tier") in ("founder_pro", "enterprise")),
            "suspended_accounts": sum(1 for u in users if u.get("is_suspended")),
            "total_simulations_run": sum(sim_counts.values()),
        },
        "users": users,
        "audit_logs": logs_resp.json() if logs_resp.status_code == 200 else [],
    }


@router.patch("/api/admin/users/{target_user_id}")
async def founder_admin_update_user(
    target_user_id: str,
    body: AdminUserUpdateRequest,
    admin: AuthenticatedUser = Depends(require_founder_admin),
):
    """Allow founders to suspend/unsuspend, adjust plan tier, or grant credits with audit logging."""
    try:
        uuid.UUID(target_user_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid target user UUID.") from exc

    supabase_url = get_supabase_url()
    service_key = get_supabase_service_key()
    if not supabase_url or not service_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase service role not configured.")

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        if body.is_suspended is not None:
            if target_user_id == admin.user_id and body.is_suspended:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot suspend your own founder account.")
            r = await client.patch(
                f"{supabase_url}/rest/v1/profiles",
                headers=headers,
                params={"id": f"eq.{target_user_id}"},
                json={"is_suspended": body.is_suspended},
            )
            if r.status_code >= 400:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to update suspension state.")

        if body.plan_tier is not None:
            r = await client.patch(
                f"{supabase_url}/rest/v1/user_subscriptions",
                headers=headers,
                params={"user_id": f"eq.{target_user_id}"},
                json={"plan_tier": body.plan_tier, "status": "active"},
            )
            if r.status_code >= 400:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to update subscription tier.")

        credit_patch: Dict[str, Any] = {}
        if body.simulations_remaining is not None:
            credit_patch["simulations_remaining"] = body.simulations_remaining
        if body.interviews_remaining is not None:
            credit_patch["interviews_remaining"] = body.interviews_remaining
        if body.focus_groups_remaining is not None:
            credit_patch["focus_groups_remaining"] = body.focus_groups_remaining
        if credit_patch:
            r = await client.patch(
                f"{supabase_url}/rest/v1/usage_credits",
                headers=headers,
                params={"user_id": f"eq.{target_user_id}"},
                json=credit_patch,
            )
            if r.status_code >= 400:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to update usage credits.")

    await persist_private_record(
        "audit_logs",
        {
            "actor_id": admin.user_id,
            "action": "admin.user_moderated",
            "metadata": {
                "target_user_id": target_user_id,
                "changes": body.model_dump(exclude_none=True),
            },
        },
    )
    return {"ok": True, "target_user_id": target_user_id, "applied": body.model_dump(exclude_none=True)}
