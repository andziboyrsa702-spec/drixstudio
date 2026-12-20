import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeWebCameraUrl } from "@/lib/live-broadcast-engine";

/**
 * Validates and classifies Network / IP / VDO.Ninja / RTSP / NDI / Mobile camera stream URLs
 * for DRIX Live Studio.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { url?: string; label?: string } = {};
  try {
    body = (await request.json()) as { url?: string; label?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const normalized = normalizeWebCameraUrl(body.url ?? "");
  if (!normalized.ok) {
    return NextResponse.json({ error: normalized.error }, { status: 400 });
  }

  if (normalized.kind === "rtsp") {
    return NextResponse.json({
      protocol: "rtsp",
      browserDirect: false,
      bridgeRequired: true,
      ffmpegArgs: [
        "-rtsp_transport", "tcp", "-i", normalized.rawUrl,
        "-f", "mjpeg", "-q:v", "5", "-r", "30", "-listen", "1",
        "http://127.0.0.1:8090/stream.mjpg"
      ],
      message:
        "RTSP camera detected. Run the local FFmpeg bridge command below (or use DRIX Desktop's built-in RTSP bridge) and connect http://127.0.0.1:8090/stream.mjpg."
    });
  }

  if (normalized.kind === "ndi") {
    return NextResponse.json({
      protocol: "ndi",
      browserDirect: false,
      bridgeRequired: true,
      message:
        "NDI source detected. Enable NDI Webcam Input on your machine and select it in any Camera 1–4 slot for low-latency 60 fps capture."
    });
  }

  if (normalized.kind === "vdo-ninja" || normalized.kind === "webrtc-iframe") {
    return NextResponse.json({
      protocol: "webrtc-iframe",
      embedUrl: normalized.embedUrl,
      browserDirect: true,
      bridgeRequired: false,
      warning: normalized.warning,
      message:
        normalized.warning ||
        "VDO.Ninja / web camera added! Preview it in the Camera card, then click Bind to Live to send its frames into your broadcast stream."
    });
  }

  return NextResponse.json({
    protocol: normalized.kind,
    embedUrl: normalized.embedUrl,
    browserDirect: true,
    bridgeRequired: false,
    message:
      normalized.kind === "mjpeg"
        ? "IP / Mobile MJPEG camera stream connected."
        : normalized.kind === "hls"
          ? "HLS (.m3u8) network stream connected."
          : "HTTP video stream connected."
  });
}
