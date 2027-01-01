import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  closeRemoteRoom,
  createOrReuseRemoteRoom,
  enqueueRemoteMobileCommand,
  getLanRemoteUrls,
  getRemoteRoomForDevice,
  pairRemoteDeviceWithCode,
  rotateRemotePairingCode,
  setRemoteDeviceApproval,
  syncRemoteHostState,
  type RemoteStudioSnapshot
} from "@/lib/live-remote-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveClientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const ua = (request.headers.get("user-agent") || "").slice(0, 48);
  return `${fwd || realIp || "local"}:${ua}`;
}

function buildRemoteUrls(request: Request, code: string) {
  const reqUrl = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || reqUrl.protocol.replace(":", "");
  const lanUrls = code ? getLanRemoteUrls(code, proto, reqUrl.port || undefined) : [];
  const originUrl = code
    ? `${reqUrl.origin}/live/remote?code=${encodeURIComponent(code)}`
    : `${reqUrl.origin}/live/remote`;
  return {
    url: lanUrls[0] || originUrl,
    lanUrls,
    originUrl
  };
}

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
  const urls = buildRemoteUrls(request, created.code);

  return NextResponse.json(
    {
      ok: true,
      roomId: created.roomId,
      code: created.code,
      codeExpiresAt: created.codeExpiresAt,
      hostSecret: created.hostSecret,
      devices: created.devices,
      ...urls,
      state: created.state
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = (searchParams.get("roomId") || "").trim();
  const deviceToken = (request.headers.get("x-drix-device-token") || "").trim();

  if (!roomId || !deviceToken) {
    return NextResponse.json(
      { ok: false, error: "Device pairing is required. Enter the 8-character code from Live Studio." },
      { status: 401 }
    );
  }

  const res = getRemoteRoomForDevice(roomId, deviceToken);
  if (!res.ok) {
    return NextResponse.json(res, { status: res.status || 403 });
  }
  return NextResponse.json(res, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  let body: {
    role?: "host" | "mobile";
    roomId?: string;
    code?: string;
    hostSecret?: string;
    hostAction?: "rotate-code" | "approve-device" | "revoke-device";
    deviceId?: string;
    operatorRole?:"director"|"audio"|"observer"|"full";
    deviceLabel?: string;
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

  // Host actions (authenticated with timing-safe 256-bit hostSecret)
  const hostSecret = (body.hostSecret || request.headers.get("x-drix-remote-secret") || "").trim();
  const roomKey = (body.roomId || body.code || "").trim();
  if (body.role === "host" || hostSecret) {
    if (!roomKey || !hostSecret) {
      return NextResponse.json({ ok: false, error: "Missing session credentials." }, { status: 401 });
    }
    if (body.hostAction === "rotate-code") {
      const rotated = rotateRemotePairingCode(roomKey, hostSecret);
      if (!rotated.ok || !rotated.code) {
        return NextResponse.json({ ok: false, error: rotated.error || "Could not rotate code." }, { status: 404 });
      }
      return NextResponse.json(
        {
          ok: true,
          code: rotated.code,
          codeExpiresAt: rotated.codeExpiresAt,
          ...buildRemoteUrls(request, rotated.code)
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    if (body.hostAction === "approve-device" || body.hostAction === "revoke-device") {
      if (!body.deviceId) {
        return NextResponse.json({ ok: false, error: "Missing deviceId." }, { status: 400 });
      }
      const decision = body.hostAction === "approve-device" ? "approved" : "revoked";
      const updated = setRemoteDeviceApproval(roomKey, hostSecret, body.deviceId, decision,Date.now(),body.operatorRole??"full");
      if (!updated.ok) {
        return NextResponse.json(updated, { status: 404 });
      }
      return NextResponse.json(updated, { headers: { "Cache-Control": "no-store" } });
    }
    const sync = syncRemoteHostState(roomKey, hostSecret, body.state);
    if (!sync.ok) {
      return NextResponse.json(sync, { status: 404 });
    }
    return NextResponse.json(sync, { headers: { "Cache-Control": "no-store" } });
  }

  // Mobile one-time pairing exchange (rate-limited, code immediately consumed, requires host approval)
  if (body.action === "pair") {
    const pairingCode = (body.code || "").trim();
    const paired = pairRemoteDeviceWithCode(
      pairingCode,
      resolveClientKey(request),
      body.deviceLabel || "Mobile Controller"
    );
    if (!paired.ok) {
      return NextResponse.json({ ok: false, error: paired.error }, { status: paired.status || 400 });
    }
    return NextResponse.json(paired, { headers: { "Cache-Control": "no-store" } });
  }

  // Mobile command execution (requires approved 256-bit deviceToken in header)
  const deviceToken = (request.headers.get("x-drix-device-token") || "").trim();
  const roomId = (body.roomId || "").trim();
  if (!roomId || !deviceToken) {
    return NextResponse.json(
      { ok: false, error: "Device authentication is required." },
      { status: 401 }
    );
  }
  const cmd = enqueueRemoteMobileCommand(roomId, deviceToken, body);
  if (!cmd.ok) {
    return NextResponse.json({ ok: false, error: cmd.error }, { status: cmd.status || 400 });
  }
  return NextResponse.json(cmd, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = (searchParams.get("roomId") || searchParams.get("code") || "").trim();
  const hostSecret = (request.headers.get("x-drix-remote-secret") || "").trim();
  if (!roomId || !hostSecret) {
    return NextResponse.json({ ok: false, error: "Missing session credentials." }, { status: 400 });
  }
  const ok = closeRemoteRoom(roomId, hostSecret);
  return NextResponse.json({ ok });
}
