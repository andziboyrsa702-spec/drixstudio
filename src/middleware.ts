import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const forwardedHeaders = new Headers(request.headers);
  if (request.nextUrl.port === "4001") {
    forwardedHeaders.set("x-drix-site-mode", "marketing");
  } else {
    forwardedHeaders.delete("x-drix-site-mode");
  }
  return updateSession(request, forwardedHeaders);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};