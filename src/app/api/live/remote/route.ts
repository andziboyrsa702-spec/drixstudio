import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  closeRemoteRoom,
  createOrReuseRemoteRoom,
  enqueueRemoteMobileCommand,
  getLanRemoteUrls,
  getRemoteRoomForMobile,
  syncRemoteHostState,
  type RemoteStudioSnapshot
} from "@/lib/live-remote-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to start Mobile Remote." }, { status: 401 });
  }

  let body: { state?: Partial<RemoteStudioSnapshot> } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // allow empty body
  }

  const created = createOrReuseRemoteRoom(user.id, body.state);
  const reqUrl = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "");
  const lanUrls = getLanRemoteUrls(created.code, proto, reqUrl.port || undefined);
  const originUrl = `${reqUrl.origin}/live/remote?code=${encodeURIComponent(created.code)}`;

  return NextResponse.json({
    ok: true,
    code: created.code,
    hostSecret: created.hostSecret,
    url: lanUrls[0] || originUrl,
    lanUrls,
    originUrl,
    state: created.state
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim();
  if (!code) {
    return NextResponse.json({ ok: false, error: "Enter the 6-character pairing code from Live Studio." }, { status: 400 });
  }
  const res = getRemoteRoomForMobile(code);
  if (!res.ok) {
    return NextResponse.json(res, { status: 404 });
  }
  return NextResponse.json(res);
}

export async function PUT(request: Request) {
  let body: {
    role?: "host" | "mobile";
    code?: string;
    hostSecret?: string;
    state?: Partial<RemoteStudioSnapshot>;
    action?: string;
    scene?: string;
    transition?: string;
    durationMs?: number;
    ftbActive?: boolean;
    muted?: boolean;
    channel?: string;
    value?: number;
    mediaId?: string;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const code = (body.code || "").trim();
  if (!code) {
    return NextResponse.json({ ok: false, error: "Missing room code." }, { status: 400 });
  }

  const hostSecret = (body.hostSecret || request.headers.get("x-drix-remote-secret") || "").trim();
  if (body.role === "host" || hostSecret) {
    const sync = syncRemoteHostState(code, hostSecret, body.state);
    if (!sync.ok) {
      return NextResponse.json(sync, { status: 404 });
    }
    return NextResponse.json(sync);
  }

  const cmd = enqueueRemoteMobileCommand(code, body);
  if (!cmd.ok) {
    return NextResponse.json(cmd, { status: 400 });
  }
  return NextResponse.json(cmd);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim();
  const hostSecret = (request.headers.get("x-drix-remote-secret") || searchParams.get("secret") || "").trim();
  if (!code || !hostSecret) {
    return NextResponse.json({ ok: false, error: "Missing code or secret." }, { status: 400 });
  }
  const ok = closeRemoteRoom(code, hostSecret);
  return NextResponse.json({ ok });
}
