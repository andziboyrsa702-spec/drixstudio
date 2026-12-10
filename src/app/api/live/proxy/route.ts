import { NextResponse } from "next/server";
import { Readable } from "node:stream";
import { createClient } from "@/lib/supabase/server";
import { connectPublicCameraStream } from "@/lib/live-proxy-security";

export const runtime = "nodejs";

const MAX_STREAMS_PER_USER = 2;
const activeStreamsByUser = new Map<string, number>();

function reserveStream(userId: string): boolean {
  const active = activeStreamsByUser.get(userId) ?? 0;
  if (active >= MAX_STREAMS_PER_USER) return false;
  activeStreamsByUser.set(userId, active + 1);
  return true;
}

function releaseStream(userId: string): void {
  const active = activeStreamsByUser.get(userId) ?? 0;
  if (active <= 1) activeStreamsByUser.delete(userId);
  else activeStreamsByUser.set(userId, active - 1);
}

/**
 * Authenticated same-origin camera stream proxy.
 *
 * The hosted proxy deliberately accepts only publicly routable IPv4 targets,
 * pins the validated DNS result for the socket connection, and revalidates
 * same-host redirects. LAN cameras must use the local DRIX Desktop bridge;
 * allowing private destinations here would expose the hosting network to SSRF.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const target = (new URL(request.url).searchParams.get("url") ?? "").trim();
  if (!target) {
    return NextResponse.json({ error: "A camera URL is required." }, { status: 400 });
  }

  if (!reserveStream(user.id)) {
    return NextResponse.json(
      { error: "You already have the maximum number of active camera proxy streams." },
      { status: 429 }
    );
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    releaseStream(user.id);
  };

  try {
    const upstream = await connectPublicCameraStream(target, request.signal);
    upstream.once("close", release);
    upstream.once("end", release);

    const contentTypeHeader = upstream.headers["content-type"];
    const contentType = Array.isArray(contentTypeHeader)
      ? contentTypeHeader[0]
      : contentTypeHeader ?? "multipart/x-mixed-replace; boundary=frame";

    return new Response(Readable.toWeb(upstream) as ReadableStream<Uint8Array>, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    release();
    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    const message = error instanceof Error ? error.message : "Could not reach the camera stream.";
    const status = /blocked|private|reserved|not supported|credentials|port|invalid|shorter/i.test(message)
      ? 400
      : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
