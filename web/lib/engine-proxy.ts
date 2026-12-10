import { NextResponse } from "next/server";
import { getFastApiConfig } from "@/lib/server-env";
import { isFounderEmail } from "@/lib/plans";
import { hasElevatedEngineAccess, resolveEffectiveRole } from "@/lib/roles";
import { createClient } from "@/utils/supabase/server";

export type CreditColumn =
  | "simulations_remaining"
  | "interviews_remaining"
  | "focus_groups_remaining";

export interface AuthenticatedContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string;
  accessToken: string;
  credits: {
    simulations_remaining: number;
    interviews_remaining: number;
    focus_groups_remaining: number;
  };
}

export async function authorizeEngineRequest(
  requiredCreditColumn?: CreditColumn
): Promise<{ ctx?: AuthenticatedContext; errorResponse?: NextResponse }> {
  const supabase = await createClient();

  // Verify authenticity via getUser() against Supabase Auth server
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  // Forward verified access_token to FastAPI engine
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_suspended, system_role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_suspended) {
    return {
      errorResponse: NextResponse.json(
        { error: "Account is suspended. Contact support@aaruindia.com.", code: "ACCOUNT_SUSPENDED" },
        { status: 403 }
      ),
    };
  }

  const { data: creditRow } = await supabase
    .from("usage_credits")
    .select("simulations_remaining, interviews_remaining, focus_groups_remaining")
    .eq("user_id", user.id)
    .maybeSingle();

  const isFounder = isFounderEmail(user.email);
  const effectiveRole = resolveEffectiveRole(
    profile?.system_role,
    user.app_metadata?.system_role
  );
  const isUnlimited = isFounder || hasElevatedEngineAccess(effectiveRole);

  const credits = isUnlimited
    ? {
        simulations_remaining: 999999,
        interviews_remaining: 999999,
        focus_groups_remaining: 999999,
      }
    : {
        simulations_remaining: creditRow?.simulations_remaining ?? 2,
        interviews_remaining: creditRow?.interviews_remaining ?? 10,
        focus_groups_remaining: creditRow?.focus_groups_remaining ?? 1,
      };

  if (!isUnlimited && requiredCreditColumn && credits[requiredCreditColumn] <= 0) {
    return {
      errorResponse: NextResponse.json(
        {
          error: `Insufficient ${requiredCreditColumn.replace("_remaining", "").replace("_", " ")} credits remaining. Please upgrade your plan.`,
        },
        { status: 402 }
      ),
    };
  }

  return {
    ctx: {
      supabase,
      userId: user.id,
      email: user.email || "",
      accessToken: session?.access_token || "",
      credits,
    },
  };
}

export function buildFastApiHeaders(accessToken: string): Record<string, string> {
  const { internalSecret } = getFastApiConfig();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  if (internalSecret) {
    headers["X-Internal-Secret"] = internalSecret;
  }
  return headers;
}
