import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Streams local/network HTTP MJPEG or camera video feeds through the same origin
 * with CORS enabled so Live Studio's Program Canvas can display & record IP/DroidCam feeds
 * without browser CORS blocking.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const target = (searchParams.get("url") ?? "").trim();
  if (!target || (!target.startsWith("http://") && !target.startsWith("https://"))) {
    return NextResponse.json({ error: "Valid http:// or https:// camera URL required." }, { status: 400 });
  }

  try {
    const upstream = await fetch(target, {
      cache: "no-store",
      signal: request.signal
    });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Camera returned HTTP ${upstream.status}` },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "multipart/x-mixed-replace; boundary=frame";
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not reach camera stream URL." },
      { status: 502 }
    );
  }
}
