import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import {
  getRtmpRelayStatus,
  startRtmpRelaySession,
  stopRtmpRelaySession,
  verifyRtmpRelayToken,
  writeRtmpRelayChunkAsync
} from "@/lib/live-rtmp-relay";
import type { BroadcastEncoderPreset } from "@/lib/live-broadcast-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveSessionAuth(
  request: Request,
  sessionId: string
): Promise<{ userId: string; endedError?: string } | null> {
  // Fast in-memory token verification avoids calling Supabase Auth twice per second
  // on every 500ms media chunk (which caused transient 401 drops mid-stream).
  const token = (request.headers.get("x-drix-stream-token") || "").trim();
  if (sessionId && token) {
    const verified = verifyRtmpRelayToken(sessionId, token);
    if (verified) return verified;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { userId: user.id };
}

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
  const { entitlements, error: entError } = await getEffectiveEntitlementsForUser(supabase, user.id);
  if (entError) {
    return NextResponse.json({ error: "Could not verify streaming plan limits." }, { status: 500 });
  }
  if (destinations.length > entitlements.limits.maxRtmpDestinations) {
    return NextResponse.json(
      {
        ok: false,
        error: `Your ${entitlements.name} plan allows up to ${entitlements.limits.maxRtmpDestinations} simultaneous streaming destination${entitlements.limits.maxRtmpDestinations === 1 ? "" : "s"}. Upgrade in Billing to stream to more destinations.`
      },
      { status: 403 }
    );
  }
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
  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
  }

  const auth = await resolveSessionAuth(request, sessionId);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.endedError) {
    return NextResponse.json({ ok: false, error: auth.endedError }, { status: 409 });
  }

  const arr = await request.arrayBuffer();
  if (arr.byteLength === 0) {
    const status = getRtmpRelayStatus(sessionId, auth.userId);
    return NextResponse.json({ ok: Boolean(status?.active), session: status });
  }

  const res = await writeRtmpRelayChunkAsync(sessionId, auth.userId, new Uint8Array(arr));
  if (!res.ok) {
    return NextResponse.json(res, { status: 409 });
  }
  return NextResponse.json(res);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  const auth = await resolveSessionAuth(request, sessionId);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = sessionId ? getRtmpRelayStatus(sessionId, auth.userId) : null;
  if (!session) {
    return NextResponse.json({ active: false, session: null });
  }
  return NextResponse.json({ active: session.active, session });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = (searchParams.get("sessionId") || "").trim();
  if (!sessionId) {
    return NextResponse.json({ ok: false, error: "Missing sessionId." }, { status: 400 });
  }
  const auth = await resolveSessionAuth(request, sessionId);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  stopRtmpRelaySession(sessionId, auth.userId);
  return NextResponse.json({ ok: true });
}
