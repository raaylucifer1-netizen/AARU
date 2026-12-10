import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceRoleClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let mode: "data_only" | "account" = "data_only";
  try {
    const body = await request.json();
    if (body?.mode === "account") mode = "account";
  } catch {
    // Default to deleting research data only
  }

  if (mode === "account") {
    return NextResponse.json(
      {
        error: "Self-service account deletion is disabled by administrator policy.",
      },
      { status: 403 }
    );
  }

  // Delete all private research records under caller's RLS first
  await Promise.all([
    supabase.from("interview_chats").delete().eq("user_id", user.id),
    supabase.from("focus_groups").delete().eq("user_id", user.id),
    supabase.from("simulations").delete().eq("user_id", user.id),
  ]);

  if (mode === "data_only") {
    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: "privacy.workspace_data_purged",
      metadata: { scope: "simulations,interview_chats,focus_groups" },
    });
    return NextResponse.json({
      ok: true,
      mode: "data_only",
      message: "All saved simulations, interview chats, and focus groups have been permanently purged.",
    });
  }

  // Full account deletion: delete auth.users (cascades profiles -> subscriptions -> credits)
  try {
    const adminClient = createServiceRoleClient();
    const { error: delErr } = await adminClient.auth.admin.deleteUser(user.id);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Service role key required to delete Auth user.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  await supabase.auth.signOut();
  return NextResponse.json({
    ok: true,
    mode: "account",
    message: "Your AARU India account and all associated data have been permanently deleted.",
  });
}
