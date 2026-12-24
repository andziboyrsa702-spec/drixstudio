import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createOAuthConnectTicket,
  getAvailableOAuthProviders,
  getUserConnectionWithSecrets,
  saveUserConnection,
  verifyOAuthConnectTicket
} from "@/lib/social-connections-store";
import {
  isSocialPlatformId,
  sanitizeReturnPath,
  SOCIAL_PLATFORMS,
  type SocialPlatformId
} from "@/lib/social-platforms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OAUTH_STATE_COOKIE_PREFIX = "drix_oauth_state_";
const OAUTH_STATE_TTL_SECONDS = 10 * 60;

type OAuthStateCookie = {
  state: string;
  userId: string;
  platform: SocialPlatformId;
  verifier: string;
  returnTo: string;
  popup: boolean;
  origin: string;
};

function resolveRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.startsWith("localhost") || forwardedHost.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${forwardedHost}`.replace(/\/$/, "");
  }
  return url.origin.replace(/\/$/, "");
}

function cookieOptions(origin: string) {
  return {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/api/publishing/oauth",
    maxAge: OAUTH_STATE_TTL_SECONDS
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPopupResultPage(opts: {
  ok: boolean;
  platform: SocialPlatformId;
  accountName?: string;
  message: string;
  origin: string;
  returnTo: string;
}) {
  const platformName = SOCIAL_PLATFORMS[opts.platform]?.name ?? opts.platform;
  const payloadJson = JSON.stringify({
    type: opts.ok ? "drix:oauth-connected" : "drix:oauth-error",
    platform: opts.platform,
    accountName: opts.accountName ?? "",
    message: opts.message
  });
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(platformName)} · DRIX STUDIO</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 20% 10%, rgba(209,26,42,0.22), transparent 55%), radial-gradient(circle at 85% 90%, rgba(214,102,52,0.14), transparent 55%), #060608; color: #f5f5f7; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", 'Inter', sans-serif; padding: 24px; }
    .card { width: 100%; max-width: 420px; border: 1px solid rgba(255,255,255,0.1); background: linear-gradient(180deg, rgba(28,28,34,0.68), rgba(16,16,20,0.62)); backdrop-filter: blur(28px) saturate(175%); border-radius: 14px; padding: 28px; text-align: center; box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 24px 60px rgba(0,0,0,0.65); }
    .badge { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; margin-bottom: 14px; background: ${opts.ok ? "rgba(48,209,88,0.14)" : "rgba(209,26,42,0.16)"}; color: ${opts.ok ? "#30d158" : "#ff453a"}; border: 1px solid ${opts.ok ? "rgba(48,209,88,0.35)" : "rgba(255,55,70,0.45)"}; }
    h1 { margin: 0 0 8px; font-size: 19px; font-weight: 600; color: #f5f5f7; letter-spacing: -0.02em; }
    p { margin: 0 0 20px; font-size: 13px; line-height: 1.55; color: #a1a1aa; }
    .btn { display: inline-block; text-decoration: none; background: #d11a2a; color: #ffffff; font-size: 13px; font-weight: 600; padding: 10px 18px; border-radius: 9px; border: none; cursor: pointer; }
    .btn:hover { background: #ff3746; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${opts.ok ? "Connected" : "Connection Issue"}</div>
    <h1>${opts.ok ? `${escapeHtml(platformName)} Connected` : `Could Not Connect ${escapeHtml(platformName)}`}</h1>
    <p>${escapeHtml(opts.message)}</p>
    <a class="btn" href="${escapeHtml(`${opts.origin}${opts.returnTo}`)}">Return to DRIX STUDIO</a>
  </div>
  <script>
    (function () {
      var payload = ${payloadJson};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, ${JSON.stringify(opts.origin)});
        }
      } catch (e) {}
      try {
        if (typeof BroadcastChannel !== "undefined") {
          var ch = new BroadcastChannel("drix-oauth");
          ch.postMessage(payload);
          ch.close();
        }
      } catch (e) {}
      if (${opts.ok ? "true" : "false"}) {
        setTimeout(function () {
          try { window.close(); } catch (e) {}
        }, 1200);
      }
    })();
  </script>
</body>
</html>`;
  return new NextResponse(html, {
    status: opts.ok ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function finishResponse(opts: {
  cookieName: string;
  origin: string;
  returnTo: string;
  popup: boolean;
  platform: SocialPlatformId;
  ok: boolean;
  accountName?: string;
  message: string;
}) {
  const response = opts.popup
    ? renderPopupResultPage(opts)
    : NextResponse.redirect(
        `${opts.origin}${opts.returnTo}${opts.returnTo.includes("?") ? "&" : "?"}${
          opts.ok
            ? `connected=${encodeURIComponent(opts.platform)}`
            : `connectError=${encodeURIComponent(opts.message)}`
        }`
      );
  response.cookies.set(opts.cookieName, "", { ...cookieOptions(opts.origin), maxAge: 0 });
  return response;
}

/**
 * POST /api/publishing/oauth
 * Issues a short-lived HMAC-signed external browser OAuth connect URL so DRIX Desktop
 * (Electron) can launch the user's real external browser (Chrome/Edge) just like OBS Studio.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: { platform?: string; returnTo?: string; popup?: boolean } = {};
  try {
    body = (await request.json()) as { platform?: string; returnTo?: string; popup?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const platform = String(body.platform ?? "").toLowerCase();
  if (!isSocialPlatformId(platform)) {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }

  const returnTo = sanitizeReturnPath(body.returnTo, "/live");
  const origin = resolveRequestOrigin(request);
  const ticket = createOAuthConnectTicket(user.id, platform, returnTo, 600);
  const providers = getAvailableOAuthProviders();
  const connectUrl = `${origin}/api/publishing/oauth?platform=${encodeURIComponent(platform)}&popup=${body.popup === false ? "0" : "1"}&returnTo=${encodeURIComponent(returnTo)}&ticket=${encodeURIComponent(ticket)}`;

  return NextResponse.json({
    url: connectUrl,
    oauthMode: providers[platform].oauthMode
  });
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = resolveRequestOrigin(request);
  const callbackPlatformRaw = requestUrl.searchParams.get("callback");

  // ── 1. OAUTH CALLBACK FROM GOOGLE / META / TWITCH / TIKTOK ────────────────
  if (callbackPlatformRaw) {
    const callbackPlatform = callbackPlatformRaw.toLowerCase();
    if (!isSocialPlatformId(callbackPlatform)) {
      return NextResponse.json({ error: "Unsupported platform callback." }, { status: 400 });
    }

    const cookieName = `${OAUTH_STATE_COOKIE_PREFIX}${callbackPlatform}`;
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(cookieName)?.value;
    let oauthCookie: OAuthStateCookie | null = null;
    try {
      if (rawCookie) {
        oauthCookie = JSON.parse(Buffer.from(rawCookie, "base64url").toString("utf8")) as OAuthStateCookie;
      }
    } catch {
      oauthCookie = null;
    }

    const returnTo = sanitizeReturnPath(oauthCookie?.returnTo, "/live");
    const popup = oauthCookie?.popup !== false;
    const returnedState = requestUrl.searchParams.get("state");

    if (!oauthCookie || !returnedState || returnedState !== oauthCookie.state) {
      return finishResponse({
        cookieName,
        origin,
        returnTo,
        popup,
        platform: callbackPlatform,
        ok: false,
        message: "Your sign-in session expired. Please click Connect again."
      });
    }

    const providerError = requestUrl.searchParams.get("error_description") || requestUrl.searchParams.get("error");
    if (providerError) {
      return finishResponse({
        cookieName,
        origin,
        returnTo,
        popup,
        platform: callbackPlatform,
        ok: false,
        message: "Sign-in was cancelled or declined."
      });
    }

    const code = requestUrl.searchParams.get("code");
    if (!code) {
      return finishResponse({
        cookieName,
        origin,
        returnTo,
        popup,
        platform: callbackPlatform,
        ok: false,
        message: "Sign-in did not complete. Please try again."
      });
    }

    const callbackOrigin = oauthCookie.origin || origin;
    const redirectUri = `${callbackOrigin}/api/publishing/oauth?callback=${callbackPlatform}`;
    const userId = oauthCookie.userId;

    try {
      // ── YOUTUBE (GOOGLE OAUTH) ───────────────────────────────────────────
      if (callbackPlatform === "youtube") {
        const clientId = process.env.YOUTUBE_CLIENT_ID;
        const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "youtube",
            ok: false,
            message: "YouTube sign-in is temporarily unavailable."
          });
        }
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
            code_verifier: oauthCookie.verifier
          }),
          cache: "no-store"
        });
        const token = (await tokenRes.json().catch(() => ({}))) as {
          access_token?: string;
          refresh_token?: string;
          expires_in?: number;
          scope?: string;
          token_type?: string;
        };
        if (!tokenRes.ok || !token.access_token) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "youtube",
            ok: false,
            message: "Could not complete Google sign-in. Please try again."
          });
        }

        const channelRes = await fetch(
          "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
          { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" }
        );
        const channelJson = (await channelRes.json().catch(() => ({}))) as {
          items?: Array<{
            id?: string;
            snippet?: { title?: string; customUrl?: string; thumbnails?: { default?: { url?: string } } };
          }>;
        };
        const ch = channelJson.items?.[0];
        const existing = await getUserConnectionWithSecrets(userId, "youtube");
        const refreshToken = token.refresh_token || existing?.secrets.refresh_token;
        const expiresAt = new Date(
          Date.now() + Math.max(60, Number(token.expires_in ?? 3600)) * 1000
        ).toISOString();
        const accountName = ch?.snippet?.title || "YouTube Channel";
        const accountId = ch?.id || `yt-${userId.slice(0, 12)}`;

        await saveUserConnection(userId, {
          platform: "youtube",
          accountId,
          accountName,
          scopes: (token.scope ?? "").split(" ").filter(Boolean),
          expiresAt,
          secrets: {
            access_token: token.access_token,
            refresh_token: refreshToken,
            expires_at: expiresAt,
            scope: token.scope ?? "",
            token_type: token.token_type ?? "Bearer",
            avatar_url: ch?.snippet?.thumbnails?.default?.url,
            channel_url: ch?.id ? `https://www.youtube.com/channel/${ch.id}` : "https://studio.youtube.com/",
            auth_method: "oauth"
          }
        });

        return finishResponse({
          cookieName,
          origin: callbackOrigin,
          returnTo,
          popup,
          platform: "youtube",
          ok: true,
          accountName,
          message: `Connected as ${accountName}. You can now Go Live or publish straight from DRIX STUDIO.`
        });
      }

      // ── FACEBOOK & INSTAGRAM (META OAUTH) ────────────────────────────────
      if (callbackPlatform === "facebook" || callbackPlatform === "instagram") {
        const appId = process.env.META_APP_ID;
        const appSecret = process.env.META_APP_SECRET;
        if (!appId || !appSecret) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: callbackPlatform,
            ok: false,
            message: "Meta sign-in is not enabled on this server yet."
          });
        }
        const tokenUrl = new URL("https://graph.facebook.com/v21.0/oauth/access_token");
        tokenUrl.searchParams.set("client_id", appId);
        tokenUrl.searchParams.set("client_secret", appSecret);
        tokenUrl.searchParams.set("redirect_uri", redirectUri);
        tokenUrl.searchParams.set("code", code);
        const tokenRes = await fetch(tokenUrl.toString(), { cache: "no-store" });
        const token = (await tokenRes.json().catch(() => ({}))) as {
          access_token?: string;
          expires_in?: number;
        };
        if (!tokenRes.ok || !token.access_token) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: callbackPlatform,
            ok: false,
            message: "Could not complete Meta sign-in. Please try again."
          });
        }

        const meRes = await fetch(
          `https://graph.facebook.com/v21.0/me?fields=id,name,picture{url}&access_token=${encodeURIComponent(token.access_token)}`,
          { cache: "no-store" }
        );
        const me = (await meRes.json().catch(() => ({}))) as {
          id?: string;
          name?: string;
          picture?: { data?: { url?: string } };
        };

        let accountId = me.id || `${callbackPlatform}-${userId.slice(0, 12)}`;
        let accountName = me.name || (callbackPlatform === "instagram" ? "Instagram Account" : "Facebook Account");
        let pageId: string | undefined;
        let pageToken: string | undefined;

        const pagesRes = await fetch(
          `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${encodeURIComponent(token.access_token)}`,
          { cache: "no-store" }
        );
        const pagesJson = (await pagesRes.json().catch(() => ({}))) as {
          data?: Array<{
            id?: string;
            name?: string;
            access_token?: string;
            instagram_business_account?: { id?: string; username?: string };
          }>;
        };
        const firstPage = pagesJson.data?.[0];
        if (callbackPlatform === "facebook" && firstPage?.id) {
          pageId = firstPage.id;
          pageToken = firstPage.access_token;
          accountId = firstPage.id;
          accountName = firstPage.name || accountName;
        } else if (callbackPlatform === "instagram") {
          const igPage = pagesJson.data?.find(p => p.instagram_business_account?.id);
          if (igPage?.instagram_business_account?.id) {
            accountId = igPage.instagram_business_account.id;
            accountName = igPage.instagram_business_account.username
              ? `@${igPage.instagram_business_account.username}`
              : accountName;
            pageId = igPage.id;
            pageToken = igPage.access_token;
          }
        }

        const expiresAt = new Date(
          Date.now() + Math.max(3600, Number(token.expires_in ?? 5184000)) * 1000
        ).toISOString();

        await saveUserConnection(userId, {
          platform: callbackPlatform,
          accountId,
          accountName,
          expiresAt,
          secrets: {
            access_token: token.access_token,
            page_id: pageId,
            page_access_token: pageToken,
            expires_at: expiresAt,
            avatar_url: me.picture?.data?.url,
            auth_method: "oauth"
          }
        });

        return finishResponse({
          cookieName,
          origin: callbackOrigin,
          returnTo,
          popup,
          platform: callbackPlatform,
          ok: true,
          accountName,
          message: `Connected as ${accountName}. You can return to DRIX STUDIO.`
        });
      }

      // ── TWITCH OAUTH ─────────────────────────────────────────────────────
      if (callbackPlatform === "twitch") {
        const clientId = process.env.TWITCH_CLIENT_ID;
        const clientSecret = process.env.TWITCH_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "twitch",
            ok: false,
            message: "Twitch sign-in is not enabled on this server yet."
          });
        }
        const tokenRes = await fetch("https://id.twitch.tv/oauth2/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            grant_type: "authorization_code",
            redirect_uri: redirectUri
          }),
          cache: "no-store"
        });
        const token = (await tokenRes.json().catch(() => ({}))) as {
          access_token?: string;
          refresh_token?: string;
          expires_in?: number;
        };
        if (!tokenRes.ok || !token.access_token) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "twitch",
            ok: false,
            message: "Could not complete Twitch sign-in. Please try again."
          });
        }

        const userRes = await fetch("https://api.twitch.tv/helix/users", {
          headers: {
            Authorization: `Bearer ${token.access_token}`,
            "Client-Id": clientId
          },
          cache: "no-store"
        });
        const userJson = (await userRes.json().catch(() => ({}))) as {
          data?: Array<{ id?: string; login?: string; display_name?: string; profile_image_url?: string }>;
        };
        const broadcaster = userJson.data?.[0];
        const accountId = broadcaster?.id || `tw-${userId.slice(0, 12)}`;
        const accountName = broadcaster?.display_name || broadcaster?.login || "Twitch Channel";
        const expiresAt = new Date(
          Date.now() + Math.max(60, Number(token.expires_in ?? 14400)) * 1000
        ).toISOString();

        await saveUserConnection(userId, {
          platform: "twitch",
          accountId,
          accountName,
          expiresAt,
          secrets: {
            access_token: token.access_token,
            refresh_token: token.refresh_token,
            broadcaster_id: broadcaster?.id,
            avatar_url: broadcaster?.profile_image_url,
            channel_url: broadcaster?.login ? `https://www.twitch.tv/${broadcaster.login}` : "https://dashboard.twitch.tv/",
            expires_at: expiresAt,
            auth_method: "oauth"
          }
        });

        return finishResponse({
          cookieName,
          origin: callbackOrigin,
          returnTo,
          popup,
          platform: "twitch",
          ok: true,
          accountName,
          message: `Connected as ${accountName}. You are ready to Go Live on Twitch.`
        });
      }

      // ── TIKTOK OAUTH ─────────────────────────────────────────────────────
      if (callbackPlatform === "tiktok") {
        const clientKey = process.env.TIKTOK_CLIENT_KEY;
        const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
        if (!clientKey || !clientSecret) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "tiktok",
            ok: false,
            message: "TikTok sign-in is not enabled on this server yet."
          });
        }
        const tokenRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_key: clientKey,
            client_secret: clientSecret,
            code,
            grant_type: "authorization_code",
            redirect_uri: redirectUri,
            code_verifier: oauthCookie.verifier
          }),
          cache: "no-store"
        });
        const token = (await tokenRes.json().catch(() => ({}))) as {
          access_token?: string;
          refresh_token?: string;
          open_id?: string;
          expires_in?: number;
        };
        if (!tokenRes.ok || !token.access_token) {
          return finishResponse({
            cookieName,
            origin: callbackOrigin,
            returnTo,
            popup,
            platform: "tiktok",
            ok: false,
            message: "Could not complete TikTok sign-in. Please try again."
          });
        }
        const expiresAt = new Date(
          Date.now() + Math.max(60, Number(token.expires_in ?? 86400)) * 1000
        ).toISOString();
        const accountName = "TikTok Creator";
        await saveUserConnection(userId, {
          platform: "tiktok",
          accountId: token.open_id || `tt-${userId.slice(0, 12)}`,
          accountName,
          expiresAt,
          secrets: {
            access_token: token.access_token,
            refresh_token: token.refresh_token,
            expires_at: expiresAt,
            channel_url: "https://www.tiktok.com/live",
            auth_method: "oauth"
          }
        });
        return finishResponse({
          cookieName,
          origin: callbackOrigin,
          returnTo,
          popup,
          platform: "tiktok",
          ok: true,
          accountName,
          message: "TikTok account connected. You can return to DRIX STUDIO."
        });
      }
    } catch {
      return finishResponse({
        cookieName,
        origin: callbackOrigin,
        returnTo,
        popup,
        platform: callbackPlatform,
        ok: false,
        message: "Connection was interrupted. Please try connecting again."
      });
    }
  }

  // ── 2. START OAUTH IN BROWSER (OBS-STYLE 1-CLICK CONNECT) ────────────────
  const platformRaw = (requestUrl.searchParams.get("platform") ?? "").toLowerCase();
  if (!isSocialPlatformId(platformRaw)) {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }
  const platform: SocialPlatformId = platformRaw;
  const popup = requestUrl.searchParams.get("popup") === "1";
  const returnTo = sanitizeReturnPath(requestUrl.searchParams.get("returnTo"), "/live");
  const rawTicket = requestUrl.searchParams.get("ticket");
  const ticketPayload = verifyOAuthConnectTicket(rawTicket);

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  const activeUserId = user?.id || (ticketPayload?.platform === platform ? ticketPayload.userId : null);

  if (!activeUserId) {
    return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(returnTo)}`);
  }

  const state = `${platform}:${randomUUID()}`;
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const cookieValue = Buffer.from(
    JSON.stringify({
      state,
      userId: activeUserId,
      platform,
      verifier,
      returnTo,
      popup,
      origin
    } satisfies OAuthStateCookie)
  ).toString("base64url");
  const redirectUri = `${origin}/api/publishing/oauth?callback=${platform}`;

  // ── YOUTUBE: Direct Google OAuth OR Zero-Config Supabase Google OAuth Bridge ─
  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    if (clientId && clientSecret) {
      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.searchParams.set("client_id", clientId);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("access_type", "offline");
      authUrl.searchParams.set("prompt", "consent select_account");
      authUrl.searchParams.set("include_granted_scopes", "true");
      authUrl.searchParams.set(
        "scope",
        "https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly"
      );
      authUrl.searchParams.set("code_challenge", challenge);
      authUrl.searchParams.set("code_challenge_method", "S256");
      authUrl.searchParams.set("state", state);

      const res = NextResponse.redirect(authUrl.toString());
      res.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}youtube`, cookieValue, cookieOptions(origin));
      return res;
    }

    // Zero-Config Google Account Sign-In Bridge (takes user straight to Google account login!)
    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
    if (supabaseUrl && supabaseKey) {
      try {
        const settingsRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
          headers: { apikey: supabaseKey },
          cache: "no-store",
          signal: AbortSignal.timeout(4000)
        });
        if (settingsRes.ok) {
          const settings = (await settingsRes.json().catch(() => ({}))) as {
            external?: { google?: boolean };
          };
          if (settings.external && settings.external.google === false) {
            return renderPopupResultPage({
              ok: false,
              platform: "youtube",
              origin,
              returnTo,
              message:
                "Google account connection is currently unavailable. Click the key icon next to Connect YouTube to enter your YouTube Stream Key directly, or try again later."
            });
          }
        }
      } catch {
        // Proceed to signInWithOAuth if settings check cannot be reached
      }
    }

    const bridgeTicket = rawTicket || createOAuthConnectTicket(activeUserId, "youtube", returnTo, 600);
    const bridgeCallback = `${origin}/auth/callback?connect=youtube&popup=${popup ? "1" : "0"}&next=${encodeURIComponent(returnTo)}&ticket=${encodeURIComponent(bridgeTicket)}`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: bridgeCallback,
        scopes:
          "https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
        queryParams: {
          access_type: "offline",
          prompt: "consent select_account"
        }
      }
    });
    if (data?.url && !error) {
      return NextResponse.redirect(data.url);
    }

    return renderPopupResultPage({
      ok: false,
      platform: "youtube",
      origin,
      returnTo,
      message: "Google sign-in could not start right now. You can also connect YouTube using the quick browser link in DRIX STUDIO."
    });
  }

  // ── FACEBOOK & INSTAGRAM (META OAUTH) ────────────────────────────────────
  if ((platform === "facebook" || platform === "instagram") && process.env.META_APP_ID && process.env.META_APP_SECRET) {
    const authUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    authUrl.searchParams.set("client_id", process.env.META_APP_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set(
      "scope",
      platform === "instagram"
        ? "public_profile,pages_show_list,instagram_basic,instagram_content_publish"
        : "public_profile,pages_show_list,pages_read_engagement,publish_video"
    );
    authUrl.searchParams.set("state", state);

    const res = NextResponse.redirect(authUrl.toString());
    res.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}${platform}`, cookieValue, cookieOptions(origin));
    return res;
  }

  // ── TWITCH OAUTH ─────────────────────────────────────────────────────────
  if (platform === "twitch" && process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET) {
    const authUrl = new URL("https://id.twitch.tv/oauth2/authorize");
    authUrl.searchParams.set("client_id", process.env.TWITCH_CLIENT_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "channel:read:stream_key channel:manage:broadcast");
    authUrl.searchParams.set("force_verify", "true");
    authUrl.searchParams.set("state", state);

    const res = NextResponse.redirect(authUrl.toString());
    res.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}twitch`, cookieValue, cookieOptions(origin));
    return res;
  }

  // ── TIKTOK OAUTH ─────────────────────────────────────────────────────────
  if (platform === "tiktok" && process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET) {
    const authUrl = new URL("https://www.tiktok.com/v2/auth/authorize/");
    authUrl.searchParams.set("client_key", process.env.TIKTOK_CLIENT_KEY);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "user.info.basic,video.upload");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("state", state);

    const res = NextResponse.redirect(authUrl.toString());
    res.cookies.set(`${OAUTH_STATE_COOKIE_PREFIX}tiktok`, cookieValue, cookieOptions(origin));
    return res;
  }

  return NextResponse.redirect(SOCIAL_PLATFORMS[platform].liveDashboardUrl);
}
