import { NextRequest, NextResponse } from "next/server";
import {
  attachVaultCookie,
  hashFounderPassword,
  recordFounderAudit,
  validatePasswordStrength,
  verifyFounderGate1,
} from "@/lib/founderCrypto";
import { createServiceRoleClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { founder, errorResponse } = await verifyFounderGate1();
    if (errorResponse || !founder) return errorResponse!;

    const body = await request.json().catch(() => ({}));
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passcode and confirmation do not match." },
        { status: 400 }
      );
    }

    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      return NextResponse.json({ error: strengthErr }, { status: 400 });
    }

    const admin = createServiceRoleClient();
    const { data: existing, error: selectErr } = await admin
      .from("founder_admin_credentials")
      .select("user_id")
      .eq("user_id", founder.userId)
      .maybeSingle();

    if (selectErr) {
      return NextResponse.json({ error: selectErr.message }, { status: 500 });
    }

    if (existing) {
      return NextResponse.json(
        { error: "Founder vault password is already initialized. Use unlock or change-password." },
        { status: 409 }
      );
    }

    const { passwordHash, passwordSalt } = hashFounderPassword(password);
    const { error: insertErr } = await admin.from("founder_admin_credentials").insert({
      user_id: founder.userId,
      password_hash: passwordHash,
      password_salt: passwordSalt,
      failed_attempts: 0,
    });

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    await recordFounderAudit(founder.userId, "founder_vault.initialized", {
      email: founder.email,
    });

    const resp = NextResponse.json({ ok: true, unlocked: true });
    attachVaultCookie(resp, founder.userId);
    return resp;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Founder Vault initialization error.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
