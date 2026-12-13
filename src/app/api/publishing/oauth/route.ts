import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptPublishingSecret, encryptPublishingSecret } from "@/lib/publishing-crypto";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4000").replace(/\/$/, "");
const OAUTH_STATE_COOKIE_PREFIX = "drix_oauth_state_";
const OAUTH_STATE_TTL_SECONDS = 10 * 60;
const YOUTUBE_CALLBACK = `${SITE_URL}/api/publishing/oauth?callback=youtube`;

type OAuthCookie = { state: string; userId: string; verifier: string };
type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
};

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/publishing/oauth",
    maxAge: OAUTH_STATE_TTL_SECONDS
  };
}

function redirectToProvider(url: string, platform: string, value: string) {
  const response = NextResponse.redirect(url);
  response.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}${platform}`, value, cookieOptions());
  return response;
}

function callbackError(cookieName: string, message: string, status: number) {
  const response = NextResponse.json({ error: message }, { status });
  response.cookies.set(cookieName, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}

function finishCallback(cookieName: string) {
  const response = NextResponse.redirect(`${SITE_URL}/publishing?connected=youtube`);
  response.cookies.set(cookieName, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const callbackPlatform = requestUrl.searchParams.get("callback");

  if (callbackPlatform) {
    if (callbackPlatform !== "youtube") {
      return NextResponse.json({ error: "OAuth publishing is not implemented for this provider yet. Use the provider's manual upload workflow." }, { status: 501 });
    }

    const cookieName = `${OAUTH_STATE_COOKIE_PREFIX}youtube`;
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(cookieName)?.value;
    let oauthCookie: OAuthCookie | null = null;
    try {
      if (rawCookie) oauthCookie = JSON.parse(Buffer.from(rawCookie, "base64url").toString("utf8")) as OAuthCookie;
    } catch {
      oauthCookie = null;
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return callbackError(cookieName, "Sign in again before completing YouTube account linking.", 401);
    const { data: subscription, error: subscriptionError } = await supabase
      .from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle();
    if (subscriptionError) return callbackError(cookieName, "Could not verify your publishing entitlement.", 500);
    if (!getEntitlements(resolvePlanTier(subscription)).capabilities.directPublishing) {
      return callbackError(cookieName, "YouTube direct publishing requires an active Creator, Professional or Studio subscription.", 403);
    }
    const returnedState = requestUrl.searchParams.get("state");
    if (!oauthCookie || !user || oauthCookie.userId !== user.id || returnedState !== oauthCookie.state) {
      return callbackError(cookieName, "YouTube OAuth state or signed-in account validation failed. Restart the connection process.", 400);
    }

    const providerError = requestUrl.searchParams.get("error");
    if (providerError) return callbackError(cookieName, "YouTube authorization was declined or could not be completed.", 400);

    const code = requestUrl.searchParams.get("code");
    if (!code) return callbackError(cookieName, "YouTube did not return an authorization code.", 400);

    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    if (!clientId || !clientSecret || !process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY || !(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      return callbackError(cookieName, "YouTube OAuth credentials or token encryption are not configured.", 503);
    }

    try {
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: YOUTUBE_CALLBACK,
          grant_type: "authorization_code",
          code_verifier: oauthCookie.verifier
        }),
        cache: "no-store"
      });
      const token = await tokenResponse.json().catch(() => ({})) as GoogleTokenResponse;
      if (!tokenResponse.ok || !token.access_token) {
        return callbackError(cookieName, "YouTube token exchange failed. Check the registered callback URL and OAuth client configuration.", 502);
      }

      const channelResponse = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
        headers: { Authorization: `Bearer ${token.access_token}` },
        cache: "no-store"
      });
      const channelPayload = await channelResponse.json().catch(() => ({})) as {
        items?: Array<{ id?: string; snippet?: { title?: string } }>;
      };
      const channel = channelPayload.items?.[0];
      if (!channelResponse.ok || !channel?.id) {
        return callbackError(cookieName, "The authorized Google account does not expose a YouTube channel to this application.", 403);
      }

      const admin = createAdminClient();
      let refreshToken = token.refresh_token;
      if (!refreshToken) {
        const existing = await admin.from("social_connections")
          .select("token_ciphertext, token_iv, token_tag")
          .eq("user_id", user.id)
          .eq("platform", "youtube")
          .eq("provider_account_id", channel.id)
          .maybeSingle();
        if (existing.data) {
          try {
            const previous = JSON.parse(decryptPublishingSecret({
              ciphertext: existing.data.token_ciphertext,
              iv: existing.data.token_iv,
              tag: existing.data.token_tag
            })) as { refresh_token?: string };
            refreshToken = previous.refresh_token;
          } catch {
            refreshToken = undefined;
          }
        }
      }

      if (!refreshToken) {
        return callbackError(cookieName, "Google did not issue a refresh token. Revoke the DRIX app permission in your Google account and reconnect with consent enabled.", 502);
      }

      const expiresAt = new Date(Date.now() + Math.max(60, Number(token.expires_in ?? 3600)) * 1000).toISOString();
      const encrypted = encryptPublishingSecret(JSON.stringify({
        access_token: token.access_token,
        refresh_token: refreshToken,
        expires_at: expiresAt,
        scope: token.scope ?? "",
        token_type: token.token_type ?? "Bearer"
      }));
      const saved = await admin.from("social_connections").upsert({
        user_id: user.id,
        platform: "youtube",
        provider_account_id: channel.id,
        account_name: channel.snippet?.title?.slice(0, 160) || "YouTube channel",
        token_ciphertext: encrypted.ciphertext,
        token_iv: encrypted.iv,
        token_tag: encrypted.tag,
        scopes: (token.scope ?? "").split(" ").filter(Boolean),
        expires_at: expiresAt,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id,platform,provider_account_id" });
      if (saved.error) {
        return callbackError(cookieName, "YouTube connected successfully, but DRIX could not securely save the connection. Check the database migration and server secret permissions.", 500);
      }

      return finishCallback(cookieName);
    } catch {
      return callbackError(cookieName, "YouTube connection could not be completed. No provider credentials were returned to the browser.", 502);
    }
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to connect a publishing account." }, { status: 401 });
  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle();
  if (subscriptionError) return NextResponse.json({ error: "Could not verify your publishing entitlement." }, { status: 500 });
  if (!getEntitlements(resolvePlanTier(subscription)).capabilities.directPublishing) {
    return NextResponse.json({ error: "YouTube direct publishing requires an active Creator, Professional or Studio subscription." }, { status: 403 });
  }

  const platform = requestUrl.searchParams.get("platform") ?? "";
  if (platform !== "youtube") {
    return NextResponse.json({ error: "Direct OAuth account linking is currently supported for YouTube only. Use manual upload for other platforms." }, { status: 501 });
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  if (!clientId || !clientSecret || !process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY) {
    return NextResponse.json({ error: "YouTube OAuth requires YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and PUBLISHING_TOKEN_ENCRYPTION_KEY." }, { status: 503 });
  }

  const state = `youtube:${randomUUID()}`;
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const cookieValue = Buffer.from(JSON.stringify({ state, userId: user.id, verifier } satisfies OAuthCookie)).toString("base64url");

  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.searchParams.set("client_id", clientId);
  authorizationUrl.searchParams.set("redirect_uri", YOUTUBE_CALLBACK);
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("access_type", "offline");
  authorizationUrl.searchParams.set("prompt", "consent");
  authorizationUrl.searchParams.set("include_granted_scopes", "true");
  authorizationUrl.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly");
  authorizationUrl.searchParams.set("code_challenge", challenge);
  authorizationUrl.searchParams.set("code_challenge_method", "S256");
  authorizationUrl.searchParams.set("state", state);

  return redirectToProvider(authorizationUrl.toString(), platform, cookieValue);
}
