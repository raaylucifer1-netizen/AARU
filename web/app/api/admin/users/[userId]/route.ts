import { NextRequest, NextResponse } from "next/server";
import { recordFounderAudit, requireFounderWithVault } from "@/lib/founderCrypto";
import { isFounderEmail, VALID_PLAN_TIERS } from "@/lib/plans";
import { normalizeSystemRole, VALID_SYSTEM_ROLES } from "@/lib/roles";
import { createServiceRoleClient } from "@/utils/supabase/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { founder, errorResponse } = await requireFounderWithVault();
  if (errorResponse || !founder) return errorResponse!;

  const { userId } = await params;
  if (!UUID_RE.test(userId)) {
    return NextResponse.json({ error: "Invalid target user UUID." }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const admin = createServiceRoleClient();
  const appliedChanges: Record<string, unknown> = {};

  // 1. Suspension / System Role moderation on public.profiles
  const profilePatch: Record<string, unknown> = {};
  if (typeof body.is_suspended === "boolean") {
    if (userId === founder.userId && body.is_suspended) {
      return NextResponse.json(
        { error: "Cannot suspend your own active founder account." },
        { status: 400 }
      );
    }
    profilePatch.is_suspended = body.is_suspended;
    appliedChanges.is_suspended = body.is_suspended;
  }

  if (
    typeof body.system_role === "string" &&
    VALID_SYSTEM_ROLES.includes(normalizeSystemRole(body.system_role))
  ) {
    const nextRole = normalizeSystemRole(body.system_role);
    if (nextRole === "founder_admin") {
      const { data: targetProf } = await admin
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .maybeSingle();
      if (!isFounderEmail(targetProf?.email)) {
        return NextResponse.json(
          {
            error:
              "Security policy: Only authorized founder emails can hold founder clearance.",
          },
          { status: 403 }
        );
      }
    }
    if (userId === founder.userId && nextRole !== "founder_admin") {
      return NextResponse.json(
        { error: "Cannot demote your own founder clearance from inside /admin." },
        { status: 400 }
      );
    }
    profilePatch.system_role = nextRole;
    appliedChanges.system_role = nextRole;
  }

  if (Object.keys(profilePatch).length > 0) {
    const { error } = await admin.from("profiles").update(profilePatch).eq("id", userId);
    if (error) {
      // If Postgres profiles_system_role_check only allows user/founder_admin, persist work/manager in auth app_metadata
      if (error.code === "23514" && typeof profilePatch.system_role === "string") {
        const fallbackPatch = { ...profilePatch, system_role: "user" };
        const { error: retryErr } = await admin
          .from("profiles")
          .update(fallbackPatch)
          .eq("id", userId);
        if (retryErr) {
          return NextResponse.json({ error: retryErr.message }, { status: 500 });
        }
      } else {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    // Sync real Auth suspension ban + app_metadata role in Supabase Auth
    const authPatch: {
      ban_duration?: string;
      app_metadata?: Record<string, unknown>;
    } = {};

    if (typeof body.is_suspended === "boolean") {
      authPatch.ban_duration = body.is_suspended ? "876000h" : "none";
    }
    if (typeof appliedChanges.system_role === "string") {
      const { data: authUserRes } = await admin.auth.admin.getUserById(userId);
      const existingAppMeta =
        (authUserRes?.user?.app_metadata as Record<string, unknown> | undefined) || {};
      authPatch.app_metadata = {
        ...existingAppMeta,
        system_role: appliedChanges.system_role,
      };
    }
    if (Object.keys(authPatch).length > 0) {
      await admin.auth.admin.updateUserById(userId, authPatch);
    }
  }

  // 2. Plan tier update on public.user_subscriptions
  if (
    typeof body.plan_tier === "string" &&
    (VALID_PLAN_TIERS as string[]).includes(body.plan_tier)
  ) {
    const { error } = await admin
      .from("user_subscriptions")
      .upsert(
        {
          user_id: userId,
          plan_tier: body.plan_tier,
          status: "active",
        },
        { onConflict: "user_id" }
      );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    appliedChanges.plan_tier = body.plan_tier;
  }

  // 3. Direct or incremental credit adjustments on public.usage_credits
  const hasCreditPatch = [
    "simulations_remaining",
    "interviews_remaining",
    "focus_groups_remaining",
    "add_simulations",
    "add_interviews",
    "add_focus_groups",
  ].some((k) => typeof body[k] === "number");

  if (hasCreditPatch) {
    const { data: currentCred } = await admin
      .from("usage_credits")
      .select("simulations_remaining, interviews_remaining, focus_groups_remaining")
      .eq("user_id", userId)
      .maybeSingle();

    const curSim = currentCred?.simulations_remaining ?? 0;
    const curChat = currentCred?.interviews_remaining ?? 0;
    const curFg = currentCred?.focus_groups_remaining ?? 0;

    const nextSim =
      typeof body.simulations_remaining === "number"
        ? Math.max(0, Math.floor(body.simulations_remaining))
        : typeof body.add_simulations === "number"
        ? Math.max(0, curSim + Math.floor(body.add_simulations))
        : curSim;

    const nextChat =
      typeof body.interviews_remaining === "number"
        ? Math.max(0, Math.floor(body.interviews_remaining))
        : typeof body.add_interviews === "number"
        ? Math.max(0, curChat + Math.floor(body.add_interviews))
        : curChat;

    const nextFg =
      typeof body.focus_groups_remaining === "number"
        ? Math.max(0, Math.floor(body.focus_groups_remaining))
        : typeof body.add_focus_groups === "number"
        ? Math.max(0, curFg + Math.floor(body.add_focus_groups))
        : curFg;

    const { error } = await admin.from("usage_credits").upsert(
      {
        user_id: userId,
        simulations_remaining: nextSim,
        interviews_remaining: nextChat,
        focus_groups_remaining: nextFg,
      },
      { onConflict: "user_id" }
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    appliedChanges.credits = {
      simulations_remaining: nextSim,
      interviews_remaining: nextChat,
      focus_groups_remaining: nextFg,
    };
  }

  if (Object.keys(appliedChanges).length === 0) {
    return NextResponse.json({ error: "No valid changes provided." }, { status: 400 });
  }

  await recordFounderAudit(founder.userId, "admin.user_moderated", {
    target_user_id: userId,
    changes: appliedChanges,
  });

  return NextResponse.json({ ok: true, user_id: userId, applied: appliedChanges });
}
