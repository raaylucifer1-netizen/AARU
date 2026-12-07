import { NextRequest, NextResponse } from "next/server";
import {
  attachVaultCookie,
  LOCKOUT_DURATION_MS,
  MAX_VAULT_FAILED_ATTEMPTS,
  recordFounderAudit,
  verifyFounderGate1,
  verifyFounderPassword,
} from "@/lib/founderCrypto";
import { createServiceRoleClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { founder, errorResponse } = await verifyFounderGate1();
    if (errorResponse || !founder) return errorResponse!;

    const body = await request.json().catch(() => ({}));
    const password = String(body.password || "");
    if (!password) {
      return NextResponse.json({ error: "Founder passcode is required." }, { status: 400 });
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
      return NextResponse.json(
        { error: "Founder passcode not initialized yet.", requiresSetup: true },
        { status: 400 }
      );
    }

    // Enforce lockout cooldown if >= 5 failed attempts
    if (cred.locked_until) {
      const msLeft = new Date(cred.locked_until).getTime() - Date.now();
      if (msLeft > 0) {
        const retryAfterSeconds = Math.ceil(msLeft / 1000);
        return NextResponse.json(
          {
            error: `Vault locked due to too many failed attempts. Retry in ${Math.ceil(
              retryAfterSeconds / 60
            )} min (${retryAfterSeconds}s).`,
            retryAfterSeconds,
            lockedUntil: cred.locked_until,
          },
          { status: 429 }
        );
      }
    }

    const valid = verifyFounderPassword(password, cred.password_hash, cred.password_salt);
    if (!valid) {
      const nextAttempts = (cred.failed_attempts ?? 0) + 1;
      const isNowLocked = nextAttempts >= MAX_VAULT_FAILED_ATTEMPTS;
      const nextLockedUntil = isNowLocked
        ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString()
        : null;

      await admin
        .from("founder_admin_credentials")
        .update({
          failed_attempts: nextAttempts,
          locked_until: nextLockedUntil,
        })
        .eq("user_id", founder.userId);

      await recordFounderAudit(
        founder.userId,
        isNowLocked ? "founder_vault.lockout_triggered" : "founder_vault.unlock_failed",
        { failed_attempts: nextAttempts }
      );

      if (isNowLocked) {
        return NextResponse.json(
          {
            error: "Too many failed attempts. Vault locked for 15 minutes.",
            retryAfterSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
            lockedUntil: nextLockedUntil,
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error: `Invalid founder passcode. ${MAX_VAULT_FAILED_ATTEMPTS - nextAttempts} attempt(s) remaining before 15-minute lockout.`,
          attemptsRemaining: MAX_VAULT_FAILED_ATTEMPTS - nextAttempts,
        },
        { status: 401 }
      );
    }

    await admin
      .from("founder_admin_credentials")
      .update({ failed_attempts: 0, locked_until: null })
      .eq("user_id", founder.userId);

    await recordFounderAudit(founder.userId, "founder_vault.unlocked", {
      email: founder.email,
    });

    const resp = NextResponse.json({ ok: true, unlocked: true });
    attachVaultCookie(resp, founder.userId);
    return resp;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Founder Vault unlock error.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
