import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  deleteUserConnection,
  getAvailableOAuthProviders,
  listUserConnections,
  saveUserConnection
} from "@/lib/social-connections-store";
import { isBareRtmpServerUrl, isSocialPlatformId, SOCIAL_PLATFORMS } from "@/lib/social-platforms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view connected accounts." }, { status: 401 });
  }
  const connections = await listUserConnections(user.id);
  const providers = getAvailableOAuthProviders();
  return NextResponse.json(
    { connections, providers },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * POST /api/publishing/connections
 * Saves an encrypted Stream Key connection for quick 1-click Go Live on any platform.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: { platform?: string; accountName?: string; streamKey?: string } = {};
  try {
    body = (await request.json()) as { platform?: string; accountName?: string; streamKey?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const platform = String(body.platform ?? "").toLowerCase();
  if (!isSocialPlatformId(platform)) {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }

  const streamKey = String(body.streamKey ?? "").trim();
  if (!streamKey || streamKey.length < 6) {
    return NextResponse.json(
      { error: `Paste your ${SOCIAL_PLATFORMS[platform].name} Stream Key to connect.` },
      { status: 400 }
    );
  }
  if (/[\r\n]/.test(streamKey)) {
    return NextResponse.json({ error: "Stream Key contains invalid line breaks." }, { status: 400 });
  }
  if (isBareRtmpServerUrl(streamKey)) {
    return NextResponse.json(
      {
        error: `That looks like the ${SOCIAL_PLATFORMS[platform].name} Server URL, not your Stream Key. Copy the Stream Key (for example xxxx-xxxx-xxxx-xxxx) from ${SOCIAL_PLATFORMS[platform].name} Live and paste it instead.`
      },
      { status: 400 }
    );
  }

  const meta = SOCIAL_PLATFORMS[platform];
  const accountName =
    String(body.accountName ?? "").trim().slice(0, 100) || `${meta.name} Channel`;

  const saved = await saveUserConnection(user.id, {
    platform,
    accountId: `${platform}-key-${user.id.slice(0, 12)}`,
    accountName,
    secrets: {
      stream_key: streamKey,
      channel_url: meta.liveDashboardUrl,
      auth_method: "stream-key"
    }
  });

  return NextResponse.json({ connection: saved }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const url = new URL(request.url);
  const platform = (url.searchParams.get("platform") ?? "").toLowerCase();
  if (!isSocialPlatformId(platform)) {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }

  await deleteUserConnection(user.id, platform);
  return NextResponse.json({ disconnected: platform });
}
