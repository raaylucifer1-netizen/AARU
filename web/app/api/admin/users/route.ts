import { NextRequest, NextResponse } from "next/server";
import { requireFounderWithVault } from "@/lib/founderCrypto";
import { resolveEffectiveRole } from "@/lib/roles";
import { createServiceRoleClient } from "@/utils/supabase/server";

const ONLINE_WINDOW_MS = 3 * 60 * 1000;

function categorizeAuditAction(action: string): "engine" | "moderation" | "vault" | "profile" {
  const a = action.toLowerCase();
  if (a.startsWith("engine.") || a.includes("simulation") || a.includes("interview") || a.includes("focus_group")) {
    return "engine";
  }
  if (a.includes("user_moderated") || a.includes("suspend") || a.includes("role")) {
    return "moderation";
  }
  if (a.startsWith("founder_vault.") || a.includes("two_tower") || a.startsWith("auth.")) {
    return "vault";
  }
  return "profile";
}

export async function GET(request: NextRequest) {
  const { founder, errorResponse } = await requireFounderWithVault();
  if (errorResponse || !founder) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const tierFilter = (searchParams.get("tier") || "all").trim();
  const statusFilter = (searchParams.get("status") || "all").trim();

  const admin = createServiceRoleClient();
  const [
    { data: profiles },
    { data: subscriptions },
    { data: credits },
    { data: simRows },
    { data: chatRows },
    { data: fgRows },
    { data: logs },
    authListRes,
  ] = await Promise.all([
    admin
      .from("profiles")
      .select(
        "id, email, full_name, avatar_url, company_name, role_title, system_role, is_suspended, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    admin.from("user_subscriptions").select("user_id, plan_tier, status, provider, current_period_end"),
    admin
      .from("usage_credits")
      .select("user_id, simulations_remaining, interviews_remaining, focus_groups_remaining"),
    admin
      .from("simulations")
      .select("id, user_id, title, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
    admin
      .from("interview_chats")
      .select("id, user_id, persona_profile, updated_at, created_at")
      .order("updated_at", { ascending: false })
      .limit(5000),
    admin
      .from("focus_groups")
      .select("id, user_id, config, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
    admin
      .from("audit_logs")
      .select("id, actor_id, action, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.auth.admin.listUsers({ page: 1, perPage: 500 }).catch(() => ({ data: { users: [] } })),
  ]);

  const authUsers = authListRes?.data?.users || [];
  const authMap = new Map(authUsers.map((au) => [au.id, au]));
  const subMap = new Map((subscriptions || []).map((s) => [s.user_id, s]));
  const credMap = new Map((credits || []).map((c) => [c.user_id, c]));

  const countBy = (rows: Array<{ user_id: string }> | null) => {
    const map: Record<string, number> = {};
    for (const r of rows || []) {
      map[r.user_id] = (map[r.user_id] || 0) + 1;
    }
    return map;
  };
  const simCounts = countBy(simRows);
  const chatCounts = countBy(chatRows);
  const fgCounts = countBy(fgRows);

  const nowMs = Date.now();

  const allUsers = (profiles || []).map((p) => {
    const sub = subMap.get(p.id);
    const cred = credMap.get(p.id);
    const au = authMap.get(p.id);
    const effectiveRole = resolveEffectiveRole(
      p.system_role,
      (au?.app_metadata as Record<string, unknown> | undefined)?.system_role
    );
    const lastSeenAt = p.updated_at || au?.last_sign_in_at || p.created_at;
    const lastSeenMs = lastSeenAt ? Date.parse(String(lastSeenAt)) : 0;
    const isSuspended = Boolean(p.is_suspended);
    const isOnline =
      !isSuspended && Number.isFinite(lastSeenMs) && lastSeenMs > 0 && nowMs - lastSeenMs <= ONLINE_WINDOW_MS;

    return {
      user_id: p.id,
      email: p.email,
      full_name: p.full_name,
      avatar_url: p.avatar_url,
      company_name: p.company_name,
      role_title: p.role_title,
      system_role: effectiveRole,
      is_suspended: isSuspended,
      is_online: isOnline,
      last_seen_at: lastSeenAt || null,
      joined_at: p.created_at,
      plan_tier: sub?.plan_tier || "free",
      subscription_status: sub?.status || "active",
      simulations_remaining: cred?.simulations_remaining ?? 0,
      interviews_remaining: cred?.interviews_remaining ?? 0,
      focus_groups_remaining: cred?.focus_groups_remaining ?? 0,
      total_simulations: simCounts[p.id] || 0,
      total_interviews: chatCounts[p.id] || 0,
      total_focus_groups: fgCounts[p.id] || 0,
    };
  });

  const userLookup = new Map(allUsers.map((u) => [u.user_id, u]));

  const filtered = allUsers.filter((u) => {
    if (tierFilter !== "all" && u.plan_tier !== tierFilter) return false;
    if (statusFilter === "active" && u.is_suspended) return false;
    if (statusFilter === "suspended" && !u.is_suspended) return false;
    if (statusFilter === "online" && !u.is_online) return false;
    if (statusFilter === "offline" && u.is_online) return false;
    if (q) {
      const hay = `${u.email} ${u.full_name || ""} ${u.company_name || ""} ${u.system_role}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const circulatingCredits = allUsers.reduce(
    (acc, u) =>
      acc + u.simulations_remaining + u.interviews_remaining + u.focus_groups_remaining,
    0
  );

  // Enrich audit_logs + merge historical simulations/chats/focus groups for complete web work history
  const enrichedAudit = (logs || []).map((l) => {
    const actor = l.actor_id ? userLookup.get(String(l.actor_id)) : undefined;
    const actionStr = String(l.action || "system.event");
    return {
      id: String(l.id),
      actor_id: l.actor_id ? String(l.actor_id) : "system",
      actor_email: actor?.email || (l.metadata as Record<string, unknown> | null)?.email || null,
      actor_name: actor?.full_name || null,
      actor_role: actor?.system_role || null,
      action: actionStr,
      category: categorizeAuditAction(actionStr),
      metadata: (l.metadata as Record<string, unknown>) || {},
      created_at: String(l.created_at || ""),
    };
  });

  const seenEngineKeys = new Set(
    enrichedAudit
      .filter((x) => x.category === "engine")
      .map((x) => `${x.actor_id}:${x.created_at.slice(0, 16)}`)
  );

  const syntheticHistory: typeof enrichedAudit = [];
  for (const s of (simRows || []).slice(0, 40)) {
    const key = `${s.user_id}:${String(s.created_at || "").slice(0, 16)}`;
    if (seenEngineKeys.has(key)) continue;
    const actor = userLookup.get(s.user_id);
    syntheticHistory.push({
      id: `sim-${s.id}`,
      actor_id: s.user_id,
      actor_email: actor?.email || null,
      actor_name: actor?.full_name || null,
      actor_role: actor?.system_role || null,
      action: "engine.simulation_run",
      category: "engine",
      metadata: { product_name: s.title, status: s.status },
      created_at: String(s.created_at || ""),
    });
  }
  for (const c of (chatRows || []).slice(0, 30)) {
    const ts = String(c.updated_at || c.created_at || "");
    const actor = userLookup.get(c.user_id);
    const pProf = (c.persona_profile || {}) as Record<string, unknown>;
    syntheticHistory.push({
      id: `chat-${c.id}`,
      actor_id: c.user_id,
      actor_email: actor?.email || null,
      actor_name: actor?.full_name || null,
      actor_role: actor?.system_role || null,
      action: "engine.interview_chat",
      category: "engine",
      metadata: {
        persona: pProf.persona_id || pProf.name || "Synthetic Persona",
        product: pProf.product_name || "Interview Session",
      },
      created_at: ts,
    });
  }
  for (const f of (fgRows || []).slice(0, 30)) {
    const actor = userLookup.get(f.user_id);
    const cfg = (f.config || {}) as Record<string, unknown>;
    const prod = (cfg.product || {}) as Record<string, unknown>;
    syntheticHistory.push({
      id: `fg-${f.id}`,
      actor_id: f.user_id,
      actor_email: actor?.email || null,
      actor_name: actor?.full_name || null,
      actor_role: actor?.system_role || null,
      action: "engine.focus_group_run",
      category: "engine",
      metadata: { product: prod.product_name || "Focus Group Panel" },
      created_at: String(f.created_at || ""),
    });
  }

  const combinedLogs = [...enrichedAudit, ...syntheticHistory]
    .sort((a, b) => Date.parse(b.created_at || "0") - Date.parse(a.created_at || "0"))
    .slice(0, 200);

  return NextResponse.json({
    summary: {
      total_users: allUsers.length,
      online_users: allUsers.filter((u) => u.is_online).length,
      offline_users: allUsers.filter((u) => !u.is_online).length,
      active_paid_subscriptions: allUsers.filter(
        (u) => u.plan_tier !== "free" && u.subscription_status === "active"
      ).length,
      total_simulations_executed: (simRows || []).length,
      total_credits_circulating: circulatingCredits,
      suspended_users: allUsers.filter((u) => u.is_suspended).length,
    },
    users: filtered,
    audit_logs: combinedLogs,
  });
}
