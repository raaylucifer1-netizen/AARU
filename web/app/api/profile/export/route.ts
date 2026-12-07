import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    { data: profile },
    { data: subscription },
    { data: credits },
    { data: simulations },
    { data: interviewChats },
    { data: focusGroups },
    { data: auditLogs },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("usage_credits").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("simulations").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("interview_chats").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("focus_groups").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("audit_logs").select("*").eq("actor_id", user.id).order("created_at", { ascending: false }).limit(100),
  ]);

  const exportPayload = {
    exported_at: new Date().toISOString(),
    platform: "AARU India",
    compliance: "DPDP / Privacy Policy Section 5 & 7",
    account_id: user.id,
    profile: profile ?? null,
    subscription: subscription ?? null,
    usage_credits: credits ?? null,
    simulations: simulations ?? [],
    interview_chats: interviewChats ?? [],
    focus_groups: focusGroups ?? [],
    audit_logs: auditLogs ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="aaru-india-data-${user.id.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
