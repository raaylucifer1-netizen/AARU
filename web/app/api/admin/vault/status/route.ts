import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  FOUNDER_VAULT_COOKIE,
  verifyFounderGate1,
  verifyVaultToken,
} from "@/lib/founderCrypto";
import { createServiceRoleClient } from "@/utils/supabase/server";

export async function GET() {
  const { founder, errorResponse } = await verifyFounderGate1();
  if (errorResponse || !founder) return errorResponse!;

  const admin = createServiceRoleClient();
  const { data: cred } = await admin
    .from("founder_admin_credentials")
    .select("user_id, failed_attempts, locked_until")
    .eq("user_id", founder.userId)
    .maybeSingle();

  const cookieStore = await cookies();
  const vaultToken = cookieStore.get(FOUNDER_VAULT_COOKIE)?.value;
  const unlocked = Boolean(cred) && verifyVaultToken(vaultToken, founder.userId);

  let lockRemainingSeconds = 0;
  if (cred?.locked_until) {
    const msLeft = new Date(cred.locked_until).getTime() - Date.now();
    if (msLeft > 0) lockRemainingSeconds = Math.ceil(msLeft / 1000);
  }

  return NextResponse.json({
    hasPassword: Boolean(cred),
    unlocked,
    failedAttempts: cred?.failed_attempts ?? 0,
    lockedUntil: lockRemainingSeconds > 0 ? cred?.locked_until : null,
    lockRemainingSeconds,
  });
}
