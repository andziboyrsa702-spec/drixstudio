import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

export async function updateSession(request: NextRequest, forwardedHeaders?: Headers) {
  const nextRequest = forwardedHeaders ? { headers: forwardedHeaders } : request;
  let response = NextResponse.next({ request: nextRequest });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  // Short-circuit unauthenticated requests so public routes skip cloud auth/MFA round-trips.
  const hasAuthCookie = request.cookies.getAll().some(c => c.name.startsWith("sb-"));
  if (!hasAuthCookie) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: nextRequest });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });

  let user = null;
  try {
    const result = await supabase.auth.getUser();
    if (result.error) {
      const code = (result.error as { code?: string }).code ?? "";
      if (code === "refresh_token_not_found" || /invalid refresh token|refresh token not found/i.test(result.error.message)) {
        // Clear stale auth cookies once so subsequent requests stop retrying a dead token.
        request.cookies
          .getAll()
          .filter(c => c.name.startsWith("sb-"))
          .forEach(c => {
            response.cookies.delete(c.name);
          });
      }
    } else {
      user = result.data.user;
    }
  } catch {
    request.cookies
      .getAll()
      .filter(c => c.name.startsWith("sb-"))
      .forEach(c => {
        response.cookies.delete(c.name);
      });
  }
  const pathname = request.nextUrl.pathname;
  const hasVerifiedMfa = Array.isArray(user?.factors) && user.factors.some(f => f.status === "verified");
  if (user && hasVerifiedMfa && !pathname.startsWith("/auth/mfa") && !pathname.startsWith("/auth/callback")) {
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const requiresChallenge = assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2";
    if (requiresChallenge) {
      if (pathname.startsWith("/api/")) {
        const denied = NextResponse.json({ error: "Complete your multi-factor authentication challenge to continue." }, { status: 403 });
        response.cookies.getAll().forEach(cookie => denied.cookies.set(cookie));
        return denied;
      }
      const destination = request.nextUrl.clone();
      destination.pathname = "/auth/mfa";
      destination.search = "";
      const redirectResponse = NextResponse.redirect(destination);
      response.cookies.getAll().forEach(cookie => redirectResponse.cookies.set(cookie));
      return redirectResponse;
    }
  }
  return response;
}
