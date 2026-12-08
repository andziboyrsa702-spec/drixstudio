import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Validates and inspects Network / IP / RTSP / NDI / Mobile camera stream URLs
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

  const rawUrl = (body.url ?? "").trim();
  if (!rawUrl) {
    return NextResponse.json({ error: "Stream URL is required." }, { status: 400 });
  }

  const lower = rawUrl.toLowerCase();
  if (lower.startsWith("rtsp://") || lower.startsWith("rtsps://")) {
    return NextResponse.json({
      protocol: "rtsp",
      browserDirect: false,
      bridgeRequired: true,
      ffmpegCommand: `ffmpeg -rtsp_transport tcp -i "${rawUrl}" -f mjpeg -q:v 5 -r 30 -listen 1 http://127.0.0.1:8090/stream.mjpg`,
      message:
        "RTSP detected. Browsers cannot decode raw TCP/UDP RTSP natively — run the local FFmpeg bridge command above (or NDI/OBS Virtual Camera) and connect http://127.0.0.1:8090/stream.mjpg."
    });
  }

  if (lower.startsWith("ndi://")) {
    return NextResponse.json({
      protocol: "ndi",
      browserDirect: false,
      bridgeRequired: true,
      message:
        "NDI source detected. Enable NDI Tools Webcam Input (Virtual Camera) and select it in any CAM 1–4 hardware slot for zero-latency 60fps capture."
    });
  }

  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    const isHls = lower.includes(".m3u8");
    const isMjpeg =
      lower.includes("mjpg") ||
      lower.includes("mjpeg") ||
      lower.includes("/video") ||
      lower.includes("shot.jpg") ||
      lower.includes(":4747") ||
      lower.includes(":8080");
    return NextResponse.json({
      protocol: isHls ? "hls" : isMjpeg ? "mjpeg" : "http-video",
      browserDirect: true,
      bridgeRequired: false,
      message: isMjpeg
        ? "IP / Mobile MJPEG camera stream ready (DroidCam / IP Webcam / Network Camera)."
        : isHls
          ? "HLS (.m3u8) network stream ready."
          : "HTTP video stream ready for Live Studio canvas."
    });
  }

  return NextResponse.json(
    {
      error:
        "Unsupported protocol. Use http://, https:// (MJPEG/HLS/DroidCam/IP Webcam), rtsp://, or ndi://."
    },
    { status: 400 }
  );
}
