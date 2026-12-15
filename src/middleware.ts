import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const forwardedHeaders = new Headers(request.headers);
  if (request.nextUrl.port === "4001") {
    forwardedHeaders.set("x-drix-site-mode", "marketing");
    forwardedHeaders.delete("x-drix-app-mode");
  } else if (request.nextUrl.port) {
    // Any explicitly ported local dev server is a desktop workspace, including
    // Electron's fallback ports when the default 4000 port is already occupied.
    forwardedHeaders.delete("x-drix-site-mode");
    forwardedHeaders.set("x-drix-app-mode", "desktop");
  } else {
    forwardedHeaders.delete("x-drix-site-mode");
    forwardedHeaders.delete("x-drix-app-mode");
  }
  return updateSession(request, forwardedHeaders);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};