import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const forwardedHeaders = new Headers(request.headers);
  if (request.nextUrl.port === "4001") {
    forwardedHeaders.set("x-drix-site-mode", "marketing");
    forwardedHeaders.delete("x-drix-app-mode");
  } else if (request.nextUrl.port) {
    // Dedicated local workspace ports: web app (4003) and isolated desktop app (43110+).
    forwardedHeaders.delete("x-drix-site-mode");
    forwardedHeaders.set("x-drix-app-mode", "desktop");
  } else {
    forwardedHeaders.delete("x-drix-site-mode");
    forwardedHeaders.delete("x-drix-app-mode");
  }

  // Live RTMP media chunk uploads carry an authenticated in-memory stream token minted by POST /api/live/rtmp.
  // Skipping Supabase cloud auth round-trips on 500ms binary chunks prevents mid-stream latency spikes and drops.
  if (
    request.nextUrl.pathname === "/api/live/rtmp" &&
    (request.method === "PUT" || request.method === "GET" || request.method === "DELETE") &&
    Boolean(request.headers.get("x-drix-stream-token")?.trim())
  ) {
    return NextResponse.next({ request: { headers: forwardedHeaders } });
  }

  // Mobile Live Scene Switcher Remote uses an in-memory 6-character pairing code (no separate phone login required).
  if (
    request.nextUrl.pathname === "/live/remote" ||
    (request.nextUrl.pathname === "/api/live/remote" &&
      (request.method === "GET" || request.method === "PUT" || request.method === "DELETE"))
  ) {
    return NextResponse.next({ request: { headers: forwardedHeaders } });
  }

  // Public health/status probes and live network bandwidth probe must stay fast and never trigger cloud auth round-trips.
  if (
    request.nextUrl.pathname === "/api/health" ||
    request.nextUrl.pathname === "/api/status" ||
    request.nextUrl.pathname === "/api/live/network-probe" ||
    request.nextUrl.pathname === "/api/fonts/google-ttf"
  ) {
    return NextResponse.next({ request: { headers: forwardedHeaders } });
  }

  return updateSession(request, forwardedHeaders);
}

export const config = {
  // Exclude static assets, fonts, audio worklets, and media files so they never hit Supabase auth/MFA.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|audio/|brand/|screenshots/|templates/|drix-intros/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|otf|css|js|map|mp3|wav|ogg|mp4|webm|json)$).*)"
  ]
};