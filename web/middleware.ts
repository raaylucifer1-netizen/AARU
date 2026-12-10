import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isFounderEmail } from "@/lib/plans";

const PUBLIC_PATHS = ["/login", "/auth/callback", "/auth/signout", "/privacy", "/terms"];

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Verify/refresh session via JWKS locally
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ? String(claimsData.claims.sub) : null;
  const isAuthenticated = Boolean(userId);
  const { pathname, search } = request.nextUrl;

  if (pathname === "/api/health" || pathname === "/auth/signout") {
    return supabaseResponse;
  }

  let cachedProfile: { email?: string | null; system_role?: string | null; is_suspended?: boolean | null } | null = null;
  if (isAuthenticated && userId) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("email, system_role, is_suspended")
      .eq("id", userId)
      .maybeSingle();
    cachedProfile = prof;

    if (prof?.is_suspended) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            error: "Account suspended. Access has been revoked by an administrator.",
            code: "ACCOUNT_SUSPENDED",
          },
          { status: 403 }
        );
      }

      await supabase.auth.signOut();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "?error=suspended";
      const redirectResp = NextResponse.redirect(loginUrl);
      for (const c of supabaseResponse.cookies.getAll()) {
        redirectResp.cookies.set(c);
      }
      return redirectResp;
    }
  }

  if (pathname.startsWith("/api/")) {
    if (!isAuthenticated || !userId) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      );
    }

    // Strict Gate 1 check inside middleware for all /api/admin/* endpoints
    if (pathname.startsWith("/api/admin")) {
      if (
        !cachedProfile ||
        cachedProfile.system_role !== "founder_admin" ||
        cachedProfile.is_suspended ||
        !isFounderEmail(cachedProfile.email)
      ) {
        return NextResponse.json(
          { error: "Forbidden: Founder Admin clearance required." },
          { status: 403 }
        );
      }
    }

    return supabaseResponse;
  }

  const isPublic =
    pathname === "/" ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (pathname === "/login" && isAuthenticated) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  if (!isPublic && !isAuthenticated) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = pathname === "/" && !search ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(loginUrl);
  }

  // Strict Gate 1 check inside middleware for /admin routes: bounce non-founders straight back to /
  if (isAuthenticated && userId && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
    if (
      !cachedProfile ||
      cachedProfile.system_role !== "founder_admin" ||
      cachedProfile.is_suspended ||
      !isFounderEmail(cachedProfile.email)
    ) {
      const studioUrl = request.nextUrl.clone();
      studioUrl.pathname = "/";
      studioUrl.search = "";
      return NextResponse.redirect(studioUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|json|html|woff2|mp4|webm|map)$).*)",
  ],
};
