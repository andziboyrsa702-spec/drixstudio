import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getUserConnectionWithSecrets,
  saveUserConnection,
  verifyOAuthConnectTicket
} from "@/lib/social-connections-store";
import { sanitizeReturnPath } from "@/lib/social-platforms";

function safeNextPath(raw: string | null): string {
  return sanitizeReturnPath(raw, "/");
}

function renderConnectedPopup(origin: string, nextPath: string, accountName: string) {
  const safeName = accountName.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const payload = JSON.stringify({
    type: "drix:oauth-connected",
    platform: "youtube",
    accountName,
    message: `Connected as ${accountName}`
  });
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>YouTube Connected · DRIX STUDIO</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #000000; color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; padding: 24px; }
    .card { width: 100%; max-width: 420px; border: 1px solid #242424; background: #0a0a0a; border-radius: 10px; padding: 28px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.85); }
    .badge { display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; margin-bottom: 14px; background: #062c1c; color: #4ade80; border: 1px solid #166534; }
    h1 { margin: 0 0 8px; font-size: 19px; font-weight: 600; color: #ffffff; }
    p { margin: 0 0 20px; font-size: 13px; line-height: 1.55; color: #a3a3a3; }
    .btn { display: inline-block; text-decoration: none; background: #c91522; color: #ffffff; font-size: 13px; font-weight: 600; padding: 10px 18px; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Connected</div>
    <h1>YouTube Connected</h1>
    <p>Signed in as <strong>${safeName}</strong>. Returning to DRIX STUDIO…</p>
    <a class="btn" href="${origin}${nextPath}">Return to DRIX STUDIO</a>
  </div>
  <script>
    (function () {
      var payload = ${payload};
      try { if (window.opener && !window.opener.closed) window.opener.postMessage(payload, ${JSON.stringify(origin)}); } catch (e) {}
      try { if (typeof BroadcastChannel !== "undefined") { var ch = new BroadcastChannel("drix-oauth"); ch.postMessage(payload); ch.close(); } } catch (e) {}
      setTimeout(function () { try { window.close(); } catch (e) {} }, 1100);
    })();
  </script>
</body>
</html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeNextPath(requestUrl.searchParams.get("next"));
  const connectPlatform = requestUrl.searchParams.get("connect");
  const isPopup = requestUrl.searchParams.get("popup") === "1";
  const ticketPayload = verifyOAuthConnectTicket(requestUrl.searchParams.get("ticket"));
  const providerError =
    requestUrl.searchParams.get("error_description") || requestUrl.searchParams.get("error");

  if (providerError) {
    if (connectPlatform === "youtube") {
      return NextResponse.redirect(
        new URL(`${next}${next.includes("?") ? "&" : "?"}connectError=${encodeURIComponent(providerError)}`, requestUrl.origin)
      );
    }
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
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL(
        "/login?error=" + encodeURIComponent("Sign-in could not be completed. Please try again."),
        requestUrl.origin
      )
    );
  }

  // OBS-style 1-click YouTube account connection via Google OAuth
  if (connectPlatform === "youtube") {
    const session = data.session;
    const targetUserId = ticketPayload?.userId || session?.user?.id;
    const providerToken = session?.provider_token;
    const providerRefresh = session?.provider_refresh_token;

    if (targetUserId && providerToken) {
      let accountId = `yt-${targetUserId.slice(0, 12)}`;
      let accountName =
        (session?.user?.user_metadata?.full_name as string | undefined) ||
        (session?.user?.user_metadata?.name as string | undefined) ||
        session?.user?.email ||
        "YouTube Channel";
      let avatarUrl: string | undefined = session?.user?.user_metadata?.avatar_url as string | undefined;
      let channelUrl = "https://studio.youtube.com/";

      try {
        const chRes = await fetch(
          "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
          { headers: { Authorization: `Bearer ${providerToken}` }, cache: "no-store" }
        );
        if (chRes.ok) {
          const chJson = (await chRes.json()) as {
            items?: Array<{
              id?: string;
              snippet?: { title?: string; thumbnails?: { default?: { url?: string } } };
            }>;
          };
          const ch = chJson.items?.[0];
          if (ch?.id) {
            accountId = ch.id;
            channelUrl = `https://www.youtube.com/channel/${ch.id}`;
          }
          if (ch?.snippet?.title) accountName = ch.snippet.title;
          if (ch?.snippet?.thumbnails?.default?.url) avatarUrl = ch.snippet.thumbnails.default.url;
        }
      } catch {
        // Keep Google profile display name gracefully
      }

      const existing = await getUserConnectionWithSecrets(targetUserId, "youtube");
      const expiresAt = new Date(Date.now() + 3500 * 1000).toISOString();
      await saveUserConnection(targetUserId, {
        platform: "youtube",
        accountId,
        accountName,
        expiresAt,
        secrets: {
          access_token: providerToken,
          refresh_token: providerRefresh || existing?.secrets.refresh_token,
          expires_at: expiresAt,
          avatar_url: avatarUrl,
          channel_url: channelUrl,
          auth_method: "oauth"
        }
      });

      if (isPopup) {
        return renderConnectedPopup(requestUrl.origin, next === "/" ? "/live" : next, accountName);
      }
      const dest = next === "/" ? "/live" : next;
      return NextResponse.redirect(
        new URL(`${dest}${dest.includes("?") ? "&" : "?"}connected=youtube`, requestUrl.origin)
      );
    }
  }

  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
