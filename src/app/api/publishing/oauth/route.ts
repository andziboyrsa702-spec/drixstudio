import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4000").replace(/\/$/, "");

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to connect social publishing accounts." }, { status: 401 });
  }

  const platform = new URL(request.url).searchParams.get("platform") ?? "";
  const state = encodeURIComponent(`${platform}:${user.id}`);

  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    if (!clientId) {
      return NextResponse.json(
        { error: "YouTube OAuth requires YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET." },
        { status: 503 }
      );
    }
    const url =
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(`${SITE_URL}/api/publishing/oauth?callback=youtube`)}` +
      `&response_type=code&access_type=offline&prompt=consent` +
      `&scope=${encodeURIComponent("https://www.googleapis.com/auth/youtube.upload")}&state=${state}`;
    return NextResponse.redirect(url);
  }

  if (platform === "tiktok") {
    const clientKey = process.env.TIKTOK_CLIENT_KEY;
    if (!clientKey) {
      return NextResponse.json(
        { error: "TikTok OAuth requires TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET." },
        { status: 503 }
      );
    }
    const url =
      `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(clientKey)}` +
      `&response_type=code&scope=video.upload,video.publish` +
      `&redirect_uri=${encodeURIComponent(`${SITE_URL}/api/publishing/oauth?callback=tiktok`)}&state=${state}`;
    return NextResponse.redirect(url);
  }

  if (platform === "instagram" || platform === "facebook") {
    const appId = process.env.META_APP_ID;
    if (!appId) {
      return NextResponse.json(
        { error: "Meta OAuth requires META_APP_ID and META_APP_SECRET." },
        { status: 503 }
      );
    }
    const url =
      `https://www.facebook.com/v21.0/dialog/oauth?client_id=${encodeURIComponent(appId)}` +
      `&redirect_uri=${encodeURIComponent(`${SITE_URL}/api/publishing/oauth?callback=${platform}`)}` +
      `&scope=pages_show_list,instagram_basic,instagram_content_publish&state=${state}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.json({ error: "Unsupported publishing platform." }, { status: 400 });
}
