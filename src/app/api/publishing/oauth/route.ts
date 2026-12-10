import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptPublishingSecret } from "@/lib/publishing-crypto";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const OAUTH_STATE_COOKIE_PREFIX = "drix_oauth_state_";
const OAUTH_STATE_TTL_SECONDS = 10 * 60;
const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0";
type JsonRecord = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}
function number(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
async function responseJson(response: Response): Promise<JsonRecord> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = text((data as JsonRecord).error_description) || text((data as JsonRecord).error) || text((data as JsonRecord).message);
    throw new Error(detail || `Provider request failed (${response.status}).`);
  }
  return data as JsonRecord;
}
async function postForm(url: string, values: Record<string, string>): Promise<JsonRecord> {
  return responseJson(await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(values),
    cache: "no-store"
  }));
}
async function getJson(url: string, accessToken: string): Promise<JsonRecord> {
  return responseJson(await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store"
  }));
}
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
function clearStateCookie(response: NextResponse, platform: string) {
  response.cookies.delete(`${OAUTH_STATE_COOKIE_PREFIX}${platform}`);
  return response;
}

async function exchangeProviderCode(platform: string, code: string): Promise<{
  accountId: string;
  accountName: string;
  tokenPayload: JsonRecord;
  scopes: string[];
  expiresAt: string | null;
}> {
  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new Error("YouTube OAuth client credentials are not configured.");
    const token = await postForm("https://oauth2.googleapis.com/token", {
      code, client_id: clientId, client_secret: clientSecret,
      redirect_uri: `${SITE_URL}/api/publishing/oauth?callback=youtube`,
      grant_type: "authorization_code"
    });
    const accessToken = text(token.access_token);
    if (!accessToken) throw new Error("YouTube did not return an access token.");
    const channelData = await getJson("https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true", accessToken);
    const channel = Array.isArray(channelData.items) ? channelData.items[0] as JsonRecord | undefined : undefined;
    const snippet = channel?.snippet as JsonRecord | undefined;
    const accountId = text(channel?.id);
    if (!accountId) throw new Error("No YouTube channel was returned for this Google account.");
    const expiresAt = number(token.expires_in) > 0 ? new Date(Date.now() + number(token.expires_in) * 1000).toISOString() : null;
    return {
      accountId, accountName: text(snippet?.title) || "YouTube channel",
      tokenPayload: { access_token: accessToken, refresh_token: text(token.refresh_token), token_type: text(token.token_type), scope: text(token.scope), expires_at: expiresAt },
      scopes: text(token.scope).split(/\s+/).filter(Boolean), expiresAt
    };
  }

  if (platform === "tiktok") {
    const clientKey = process.env.TIKTOK_CLIENT_KEY;
    const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
    if (!clientKey || !clientSecret) throw new Error("TikTok OAuth client credentials are not configured.");
    const tokenResponse = await postForm("https://open.tiktokapis.com/v2/oauth/token/", {
      client_key: clientKey, client_secret: clientSecret, code,
      grant_type: "authorization_code",
      redirect_uri: `${SITE_URL}/api/publishing/oauth?callback=tiktok`
    });
    const token = (tokenResponse.data ?? tokenResponse) as JsonRecord;
    const accessToken = text(token.access_token);
    const accountId = text(token.open_id);
    if (!accessToken || !accountId) throw new Error("TikTok did not return a valid creator identity.");
    const profile = await getJson("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", accessToken);
    const user = ((profile.data as JsonRecord | undefined)?.user ?? {}) as JsonRecord;
    const expiresAt = number(token.expires_in) > 0 ? new Date(Date.now() + number(token.expires_in) * 1000).toISOString() : null;
    const scopes = text(token.scope).split(",").filter(Boolean);
    return {
      accountId, accountName: text(user.display_name) || "TikTok creator",
      tokenPayload: { access_token: accessToken, refresh_token: text(token.refresh_token), open_id: accountId, expires_at: expiresAt, scope: text(token.scope) },
      scopes, expiresAt
    };
  }

  if (platform === "instagram" || platform === "facebook") {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    if (!appId || !appSecret) throw new Error("Meta OAuth app credentials are not configured.");
    const redirectUri = `${SITE_URL}/api/publishing/oauth?callback=${platform}`;
    const shortToken = await responseJson(await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token?${new URLSearchParams({ client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code })}`,
      { cache: "no-store" }
    ));
    const longToken = await responseJson(await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token?${new URLSearchParams({ grant_type: "fb_exchange_token", client_id: appId, client_secret: appSecret, fb_exchange_token: text(shortToken.access_token) })}`,
      { cache: "no-store" }
    ));
    const userToken = text(longToken.access_token);
    if (!userToken) throw new Error("Meta did not return a long-lived access token.");
    const pagesData = await getJson(`https://graph.facebook.com/${META_GRAPH_VERSION}/me/accounts?fields=id,name,access_token,instagram_business_account`, userToken);
    const pages = Array.isArray(pagesData.data) ? pagesData.data as JsonRecord[] : [];
    const page = platform === "instagram"
      ? pages.find(item => !!(item.instagram_business_account as JsonRecord | undefined)?.id)
      : pages.find(item => !!item.id && !!item.access_token);
    if (!page) {
      throw new Error(platform === "instagram"
        ? "No Facebook Page linked to an Instagram professional account was found."
        : "No Facebook Page with publishing access was found.");
    }
    const instagramAccount = page.instagram_business_account as JsonRecord | undefined;
    const accountId = platform === "instagram" ? text(instagramAccount?.id) : text(page.id);
    const pageToken = text(page.access_token) || userToken;
    const expiresAt = number(longToken.expires_in) > 0 ? new Date(Date.now() + number(longToken.expires_in) * 1000).toISOString() : null;
    return {
      accountId, accountName: text(page.name) || (platform === "instagram" ? "Instagram professional account" : "Facebook Page"),
      tokenPayload: { access_token: pageToken, user_access_token: userToken, expires_at: expiresAt, page_id: text(page.id), instagram_account_id: text(instagramAccount?.id) },
      scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "instagram_basic", "instagram_content_publish"], expiresAt
    };
  }
  throw new Error("Unsupported publishing platform.");
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const callbackPlatform = requestUrl.searchParams.get("callback");

  if (callbackPlatform) {
    if (!["youtube", "tiktok", "instagram", "facebook"].includes(callbackPlatform)) {
      return NextResponse.json({ error: "Unsupported publishing platform callback." }, { status: 400 });
    }
    const cookieStore = await cookies();
    const cookieName = `${OAUTH_STATE_COOKIE_PREFIX}${callbackPlatform}`;
    const expectedState = cookieStore.get(cookieName)?.value;
    const returnedState = requestUrl.searchParams.get("state");
    const code = requestUrl.searchParams.get("code");
    const providerError = requestUrl.searchParams.get("error");
    if (!expectedState || returnedState !== expectedState || !code || providerError) {
      return clearStateCookie(NextResponse.json({
        error: providerError ? "The provider declined the account connection." : "OAuth state validation failed or the provider returned no authorization code."
      }, { status: 400 }), callbackPlatform);
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return clearStateCookie(NextResponse.json({ error: "Sign in again before completing this account connection." }, { status: 401 }), callbackPlatform);

    try {
      const connected = await exchangeProviderCode(callbackPlatform, code);
      const encrypted = encryptPublishingSecret(JSON.stringify(connected.tokenPayload));
      const admin = createAdminClient();
      const { error } = await admin.from("social_connections").upsert({
        user_id: user.id,
        platform: callbackPlatform,
        provider_account_id: connected.accountId,
        account_name: connected.accountName,
        token_ciphertext: encrypted.ciphertext,
        token_iv: encrypted.iv,
        token_tag: encrypted.tag,
        scopes: connected.scopes,
        expires_at: connected.expiresAt
      }, { onConflict: "user_id,platform,provider_account_id" });
      if (error) throw new Error("Could not securely save the connected account.");
      return clearStateCookie(NextResponse.redirect(new URL(`/publishing?connected=${callbackPlatform}`, SITE_URL)), callbackPlatform);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Account connection failed.";
      return clearStateCookie(NextResponse.json({ error: message }, { status: 502 }), callbackPlatform);
    }
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to connect social publishing accounts." }, { status: 401 });

  const platform = requestUrl.searchParams.get("platform") ?? "";
  if (!["youtube", "tiktok", "instagram", "facebook"].includes(platform)) {
    return NextResponse.json({ error: "Unsupported publishing platform." }, { status: 400 });
  }
  const state = `${platform}:${randomUUID()}`;

  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    if (!clientId || !process.env.YOUTUBE_CLIENT_SECRET) {
      return NextResponse.json({ error: "YouTube OAuth requires YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET." }, { status: 503 });
    }
    const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorizationUrl.searchParams.set("client_id", clientId);
    authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=youtube`);
    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set("access_type", "offline");
    authorizationUrl.searchParams.set("prompt", "consent");
    authorizationUrl.searchParams.set("include_granted_scopes", "true");
    authorizationUrl.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly");
    authorizationUrl.searchParams.set("state", state);
    return redirectToProvider(authorizationUrl.toString(), platform, state);
  }

  if (platform === "tiktok") {
    const clientKey = process.env.TIKTOK_CLIENT_KEY;
    if (!clientKey || !process.env.TIKTOK_CLIENT_SECRET) {
      return NextResponse.json({ error: "TikTok OAuth requires TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET." }, { status: 503 });
    }
    const authorizationUrl = new URL("https://www.tiktok.com/v2/auth/authorize/");
    authorizationUrl.searchParams.set("client_key", clientKey);
    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set("scope", "user.info.basic,video.upload,video.publish");
    authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=tiktok`);
    authorizationUrl.searchParams.set("state", state);
    return redirectToProvider(authorizationUrl.toString(), platform, state);
  }

  const appId = process.env.META_APP_ID;
  if (!appId || !process.env.META_APP_SECRET) {
    return NextResponse.json({ error: "Meta OAuth requires META_APP_ID and META_APP_SECRET." }, { status: 503 });
  }
  const authorizationUrl = new URL(`https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`);
  authorizationUrl.searchParams.set("client_id", appId);
  authorizationUrl.searchParams.set("redirect_uri", `${SITE_URL}/api/publishing/oauth?callback=${platform}`);
  authorizationUrl.searchParams.set("scope", "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish");
  authorizationUrl.searchParams.set("state", state);
  return redirectToProvider(authorizationUrl.toString(), platform, state);
}
