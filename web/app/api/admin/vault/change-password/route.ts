import { NextRequest, NextResponse } from "next/server";
import {
  attachVaultCookie,
  hashFounderPassword,
  LOCKOUT_DURATION_MS,
  MAX_VAULT_FAILED_ATTEMPTS,
  recordFounderAudit,
  validatePasswordStrength,
  verifyFounderGate1,
  verifyFounderPassword,
} from "@/lib/founderCrypto";
import { createServiceRoleClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { founder, errorResponse } = await verifyFounderGate1();
    if (errorResponse || !founder) return errorResponse!;

    const body = await request.json().catch(() => ({}));
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (!currentPassword) {
      return NextResponse.json({ error: "Current passcode is required." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: "New passcode and confirmation do not match." }, { status: 400 });
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return NextResponse.json({ error: strengthErr }, { status: 400 });
    }

    const admin = createServiceRoleClient();
    const { data: cred, error: credErr } = await admin
      .from("founder_admin_credentials")
      .select("*")
      .eq("user_id", founder.userId)
      .maybeSingle();

    if (credErr) {
      return NextResponse.json({ error: credErr.message }, { status: 500 });
    }

    if (!cred) {
      return NextResponse.json({ error: "Founder vault password has not been initialized yet." }, { status: 400 });
    }

    if (cred.locked_until && new Date(cred.locked_until).getTime() > Date.now()) {
      const secs = Math.ceil((new Date(cred.locked_until).getTime() - Date.now()) / 1000);
      return NextResponse.json(
        { error: `Vault locked. Retry in ${secs} seconds.`, retryAfterSeconds: secs },
        { status: 429 }
      );
    }

    const valid = verifyFounderPassword(currentPassword, cred.password_hash, cred.password_salt);
    if (!valid) {
      const nextAttempts = (cred.failed_attempts ?? 0) + 1;
      const lockedUntil =
        nextAttempts >= MAX_VAULT_FAILED_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString()
          : null;
      await admin
        .from("founder_admin_credentials")
        .update({ failed_attempts: nextAttempts, locked_until: lockedUntil })
        .eq("user_id", founder.userId);
      return NextResponse.json({ error: "Current passcode is incorrect." }, { status: 401 });
    }

    const { passwordHash, passwordSalt } = hashFounderPassword(newPassword);
    const { error: updateErr } = await admin
      .from("founder_admin_credentials")
      .update({
        password_hash: passwordHash,
        password_salt: passwordSalt,
        failed_attempts: 0,
        locked_until: null,
      })
      .eq("user_id", founder.userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await recordFounderAudit(founder.userId, "founder_vault.password_changed", {
      email: founder.email,
    });

    const resp = NextResponse.json({ ok: true, message: "Founder vault passcode rotated cleanly." });
    attachVaultCookie(resp, founder.userId);
    return resp;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Founder Vault password rotation error.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
