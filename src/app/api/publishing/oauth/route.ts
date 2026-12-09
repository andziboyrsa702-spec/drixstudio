import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const OAUTH_STATE_COOKIE_PREFIX = "drix_oauth_state_";
const OAUTH_STATE_TTL_SECONDS = 10 * 60;

function redirectToProvider(url: string, platform: string, state: string) {
  const response = NextResponse.redirect(url);
  response.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}${platform}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/publishing/oauth",
    maxAge: OAUTH_STATE_TTL_SECONDS
  });
  return response;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const callbackPlatform = requestUrl.searchParams.get("callback");

  // Fail closed until provider-specific token exchange and encrypted persistence
  // are implemented. Never accept a provider callback based on user-controlled
  // query parameters alone.
  if (callbackPlatform) {
    if (!["youtube", "tiktok", "instagram", "facebook"].includes(callbackPlatform)) {
      return NextResponse.json({ error: "Unsupported publishing platform callback." }, { status: 400 });
    }

    const cookieStore = await cookies();
    const cookieName = `${OAUTH_STATE_COOKIE_PREFIX}${callbackPlatform}`;
    const expectedState = cookieStore.get(cookieName)?.value;
    const returnedState = requestUrl.searchParams.get("state");

    const response = NextResponse.json(
      {
        error: expectedState && returnedState === expectedState
          ? "The sign-in response was received, but secure token exchange is not configured yet. No account was connected."
          : "OAuth state validation failed. Restart the connection process."
      },
      { status: expectedState && returnedState === expectedState ? 501 : 400 }
    );
    response.cookies.delete(cookieName);
    return response;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to connect social publishing accounts." }, { status: 401 });
  }

  const platform = requestUrl.searchParams.get("platform") ?? "";
  if (!["youtube", "tiktok", "instagram", "facebook"].includes(platform)) {
    return NextResponse.json({ error: "Unsupported publishing platform." }, { status: 400 });
  }

  // OAuth state must be unpredictable and bound to this browser session. A
  // platform-specific, HttpOnly cookie also permits separate provider tabs.
  const state = `${platform}:${randomUUID()}`;

  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    if (!clientId) {
      return NextResponse.json(
        { error: "YouTube OAuth requires YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET." },
        { status: 503 }
      );
    }

    const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorizationUrl.searchParams.set("client_id", clientId);
    authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=youtube`);
    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set("access_type", "offline");
    authorizationUrl.searchParams.set("prompt", "consent");
    authorizationUrl.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.upload");
    authorizationUrl.searchParams.set("state", state);
    return redirectToProvider(authorizationUrl.toString(), platform, state);
  }

  if (platform === "tiktok") {
    const clientKey = process.env.TIKTOK_CLIENT_KEY;
    if (!clientKey) {
      return NextResponse.json(
        { error: "TikTok OAuth requires TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET." },
        { status: 503 }
      );
    }

    const authorizationUrl = new URL("https://www.tiktok.com/v2/auth/authorize/");
    authorizationUrl.searchParams.set("client_key", clientKey);
    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set("scope", "video.upload,video.publish");
    authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=tiktok`);
    authorizationUrl.searchParams.set("state", state);
    return redirectToProvider(authorizationUrl.toString(), platform, state);
  }

  const appId = process.env.META_APP_ID;
  if (!appId) {
    return NextResponse.json(
      { error: "Meta OAuth requires META_APP_ID and META_APP_SECRET." },
      { status: 503 }
    );
  }

  const authorizationUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  authorizationUrl.searchParams.set("client_id", appId);
  authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=${platform}`);
  authorizationUrl.searchParams.set("scope", "pages_show_list,instagram_basic,instagram_content_publish");
  authorizationUrl.searchParams.set("state", state);
  return redirectToProvider(authorizationUrl.toString(), platform, state);
}
