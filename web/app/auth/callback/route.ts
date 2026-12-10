import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  FOUNDER_VAULT_COOKIE,
  FOUNDER_VAULT_TTL_SECONDS,
  signVaultToken,
} from "@/lib/founderCrypto";
import { isFounderEmail } from "@/lib/plans";
import { createClient } from "@/utils/supabase/server";

function safeNextPath(candidate: string | null): string {
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
    return "/";
  }
  return candidate;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const errorDesc = searchParams.get("error_description") || searchParams.get("error");
  const next = safeNextPath(searchParams.get("next"));

  if (errorDesc) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errorDesc)}`);
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("system_role, is_suspended")
          .eq("id", user.id)
          .maybeSingle();

        if (prof?.is_suspended) {
          await supabase.auth.signOut();
          return NextResponse.redirect(`${origin}/login?error=suspended`);
        }

        const response = NextResponse.redirect(`${origin}${next}`);
        if (
          (next === "/admin" || next.startsWith("/admin/")) &&
          isFounderEmail(user.email) &&
          prof?.system_role === "founder_admin"
        ) {
          try {
            const token = signVaultToken(user.id);
            response.cookies.set(FOUNDER_VAULT_COOKIE, token, {
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              path: "/",
              maxAge: FOUNDER_VAULT_TTL_SECONDS,
            });
          } catch {
            // Fall back to FounderVaultGate if secret unavailable
          }
        }
        return response;
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("is_suspended")
          .eq("id", user.id)
          .maybeSingle();
        if (prof?.is_suspended) {
          await supabase.auth.signOut();
          return NextResponse.redirect(`${origin}/login?error=suspended`);
        }
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("Authentication callback missing authorization code.")}`);
}
