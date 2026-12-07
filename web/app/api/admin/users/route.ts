import { NextRequest, NextResponse } from "next/server";
import { requireFounderWithVault } from "@/lib/founderCrypto";
import { createServiceRoleClient } from "@/utils/supabase/server";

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
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, full_name, avatar_url, company_name, role_title, system_role, is_suspended, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    admin.from("user_subscriptions").select("user_id, plan_tier, status, provider, current_period_end"),
    admin
      .from("usage_credits")
      .select("user_id, simulations_remaining, interviews_remaining, focus_groups_remaining"),
    admin.from("simulations").select("user_id").limit(5000),
    admin.from("interview_chats").select("user_id").limit(5000),
    admin.from("focus_groups").select("user_id").limit(5000),
    admin
      .from("audit_logs")
      .select("id, actor_id, action, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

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

  const allUsers = (profiles || []).map((p) => {
    const sub = subMap.get(p.id);
    const cred = credMap.get(p.id);
    return {
      user_id: p.id,
      email: p.email,
      full_name: p.full_name,
      avatar_url: p.avatar_url,
      company_name: p.company_name,
      role_title: p.role_title,
      system_role: p.system_role,
      is_suspended: Boolean(p.is_suspended),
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

  const filtered = allUsers.filter((u) => {
    if (tierFilter !== "all" && u.plan_tier !== tierFilter) return false;
    if (statusFilter === "active" && u.is_suspended) return false;
    if (statusFilter === "suspended" && !u.is_suspended) return false;
    if (q) {
      const hay = `${u.email} ${u.full_name || ""} ${u.company_name || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const circulatingCredits = allUsers.reduce(
    (acc, u) =>
      acc + u.simulations_remaining + u.interviews_remaining + u.focus_groups_remaining,
    0
  );

  return NextResponse.json({
    summary: {
      total_users: allUsers.length,
      active_paid_subscriptions: allUsers.filter(
        (u) => u.plan_tier !== "free" && u.subscription_status === "active"
      ).length,
      total_simulations_executed: (simRows || []).length,
      total_credits_circulating: circulatingCredits,
      suspended_users: allUsers.filter((u) => u.is_suspended).length,
    },
    users: filtered,
    audit_logs: logs || [],
  });
}
