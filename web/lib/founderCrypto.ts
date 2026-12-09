import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isFounderEmail } from "@/lib/plans";
import { getServerEnv } from "@/lib/server-env";
import { createClient, createServiceRoleClient } from "@/utils/supabase/server";

export const FOUNDER_VAULT_COOKIE = "aaru_founder_vault_token";
export const FOUNDER_VAULT_TTL_SECONDS = 4 * 60 * 60; // 4 hours
export const MAX_VAULT_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

function getVaultHmacSecret(): string {
  const secret = getServerEnv("INTERNAL_API_SECRET");
  if (!secret || secret.length < 16) {
    throw new Error(
      "INTERNAL_API_SECRET (min 16 chars) must be configured for Founder Vault HMAC signatures."
    );
  }
  return secret;
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== "string" || password.length < 10) {
    return "Passcode must be at least 10 characters long.";
  }
  if (!/[A-Za-z]/.test(password)) {
    return "Passcode must contain at least one letter.";
  }
  if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password)) {
    return "Passcode must include at least one number or symbol.";
  }
  return null;
}

export function hashFounderPassword(plainPassword: string): {
  passwordHash: string;
  passwordSalt: string;
} {
  const passwordSalt = crypto.randomBytes(32).toString("hex");
  const derived = crypto.scryptSync(plainPassword, passwordSalt, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return {
    passwordHash: derived.toString("hex"),
    passwordSalt,
  };
}

export function verifyFounderPassword(
  plainPassword: string,
  storedHashHex: string,
  saltHex: string
): boolean {
  if (!plainPassword || !storedHashHex || !saltHex) return false;
  try {
    const derived = crypto.scryptSync(plainPassword, saltHex, 64, {
      N: 16384,
      r: 8,
      p: 1,
    });
    const storedBuf = Buffer.from(storedHashHex, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function signVaultToken(userId: string): string {
  const payload = JSON.stringify({
    userId,
    exp: Date.now() + FOUNDER_VAULT_TTL_SECONDS * 1000,
  });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getVaultHmacSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyVaultToken(
  token: string | undefined | null,
  expectedUserId: string
): boolean {
  if (!token || !expectedUserId) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getVaultHmacSecret())
      .update(payloadB64)
      .digest("base64url");
    const sigBuf = Buffer.from(sigB64, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return false;
    }

    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { userId?: string; exp?: number };

    if (decoded.userId !== expectedUserId) return false;
    if (typeof decoded.exp !== "number" || Date.now() >= decoded.exp) return false;
    return true;
  } catch {
    return false;
  }
}

export function attachVaultCookie(response: NextResponse, userId: string): void {
  const token = signVaultToken(userId);
  response.cookies.set(FOUNDER_VAULT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: FOUNDER_VAULT_TTL_SECONDS,
    path: "/",
  });
}

export function clearVaultCookie(response: NextResponse): void {
  response.cookies.set(FOUNDER_VAULT_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0,
    path: "/",
  });
}

export interface FounderIdentity {
  userId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
}

export async function verifyFounderGate1(): Promise<{
  founder?: FounderIdentity;
  errorResponse?: NextResponse;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("system_role, is_suspended, full_name, avatar_url, email")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.system_role !== "founder_admin" ||
    profile.is_suspended ||
    !isFounderEmail(profile.email || user.email)
  ) {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden: Founder Admin clearance required." },
        { status: 403 }
      ),
    };
  }

  return {
    founder: {
      userId: user.id,
      email: profile.email || user.email || "",
      fullName: profile.full_name,
      avatarUrl: profile.avatar_url,
    },
  };
}

export async function requireFounderWithVault(): Promise<{
  founder?: FounderIdentity;
  errorResponse?: NextResponse;
}> {
  const gate1 = await verifyFounderGate1();
  if (gate1.errorResponse || !gate1.founder) return gate1;

  const cookieStore = await cookies();
  const vaultToken = cookieStore.get(FOUNDER_VAULT_COOKIE)?.value;
  if (!verifyVaultToken(vaultToken, gate1.founder.userId)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Founder Vault is locked. Verify your personal founder passcode." },
        { status: 423 }
      ),
    };
  }

  return gate1;
}

export async function recordFounderAudit(
  actorId: string,
  action: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    const admin = createServiceRoleClient();
    await admin.from("audit_logs").insert({
      actor_id: actorId,
      action,
      metadata,
    });
  } catch {
    // Non-fatal audit logging failure
  }
}
