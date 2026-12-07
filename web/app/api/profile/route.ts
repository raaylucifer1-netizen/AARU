import { NextRequest, NextResponse } from "next/server";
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

  const [{ data: profile }, { data: subscription }, { data: credits }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("usage_credits").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  return NextResponse.json({ profile, subscription, credits });
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const allowedUpdates: Record<string, string> = {};
    for (const field of ["full_name", "company_name", "role_title", "target_industry"]) {
      if (typeof body[field] === "string") {
        allowedUpdates[field] = body[field].trim().slice(0, 160);
      }
    }

    if (Object.keys(allowedUpdates).length === 0) {
      return NextResponse.json({ error: "No editable profile fields provided." }, { status: 400 });
    }

    const { data: updated, error: updateErr } = await supabase
      .from("profiles")
      .update(allowedUpdates)
      .eq("id", user.id)
      .select("*")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    try {
      await supabase.from("audit_logs").insert({
        actor_id: user.id,
        action: "profile.updated",
        metadata: { fields: Object.keys(allowedUpdates) },
      });
    } catch {
      // Non-fatal audit insert failure
    }

    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update profile.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
