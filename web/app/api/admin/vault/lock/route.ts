import { NextResponse } from "next/server";
import {
  clearVaultCookie,
  recordFounderAudit,
  verifyFounderGate1,
} from "@/lib/founderCrypto";

export async function POST() {
  const { founder } = await verifyFounderGate1();
  if (founder) {
    await recordFounderAudit(founder.userId, "founder_vault.locked_manual", {
      email: founder.email,
    });
  }
  const resp = NextResponse.json({ ok: true, locked: true });
  clearVaultCookie(resp);
  return resp;
}
