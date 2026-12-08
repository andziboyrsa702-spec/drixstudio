import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(raw: string | null): string {
  // Only allow same-origin relative paths to prevent open redirects
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeNextPath(requestUrl.searchParams.get("next"));
  const providerError =
    requestUrl.searchParams.get("error_description") || requestUrl.searchParams.get("error");

  if (providerError) {
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent(providerError), requestUrl.origin)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL(
        "/login?error=" + encodeURIComponent("Sign-in link is invalid or has expired."),
        requestUrl.origin
      )
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL(
        "/login?error=" + encodeURIComponent("Sign-in could not be completed. Please try again."),
        requestUrl.origin
      )
    );
  }

  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
