import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getRtmpRelayStatus,
  startRtmpRelaySession,
  stopRtmpRelaySession,
  writeRtmpRelayChunk
} from "@/lib/live-rtmp-relay";
import type { BroadcastEncoderPreset } from "@/lib/live-broadcast-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to go live." }, { status: 401 });
  }

  let body: {
    destinations?: Array<{ id: string; url: string }>;
    preset?: BroadcastEncoderPreset;
    hasAudioTrack?: boolean;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const destinations = Array.isArray(body.destinations) ? body.destinations : [];
  const result = await startRtmpRelaySession({
    userId: user.id,
    destinations,
    preset: body.preset,
    hasAudioTrack: body.hasAudioTrack
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, failed: result.failed },
      { status: 400 }
    );
  }

  return NextResponse.json(result);
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
  }

  const arr = await request.arrayBuffer();
  if (arr.byteLength === 0) {
    const status = getRtmpRelayStatus(sessionId, user.id);
    return NextResponse.json({ ok: Boolean(status?.active), session: status });
  }

  const res = writeRtmpRelayChunk(sessionId, user.id, new Uint8Array(arr));
  if (!res.ok) {
    return NextResponse.json(res, { status: 409 });
  }
  return NextResponse.json(res);
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  const session = sessionId ? getRtmpRelayStatus(sessionId, user.id) : null;
  if (!session) {
    return NextResponse.json({ active: false, session: null });
  }
  return NextResponse.json({ active: session.active, session });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  if (!sessionId) {
    return NextResponse.json({ ok: false, error: "Missing sessionId." }, { status: 400 });
  }
  stopRtmpRelaySession(sessionId, user.id);
  return NextResponse.json({ ok: true });
}
