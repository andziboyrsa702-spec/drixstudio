import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
      ffmpegArgs: [
        "-rtsp_transport", "tcp", "-i", rawUrl,
        "-f", "mjpeg", "-q:v", "5", "-r", "30", "-listen", "1",
        "http://127.0.0.1:8090/stream.mjpg"
      ],
      message:
        "RTSP camera detected. Run the local FFmpeg bridge command below (or use DRIX Desktop's built-in RTSP bridge) and connect http://127.0.0.1:8090/stream.mjpg."
    });
  }

  if (lower.startsWith("ndi://")) {
    return NextResponse.json({
      protocol: "ndi",
      browserDirect: false,
      bridgeRequired: true,
      message:
        "NDI source detected. Enable NDI Webcam Input on your machine and select it in any Camera 1–4 slot for low-latency 60 fps capture."
    });
  }

  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    // VDO.Ninja & WebRTC browser-based remote camera links
    const isWebRtcPage =
      lower.includes("vdo.ninja") ||
      lower.includes("?view=") ||
      lower.includes("&view=") ||
      lower.includes("?room=") ||
      lower.includes("&room=");

    if (isWebRtcPage) {
      let cleanEmbedUrl = rawUrl;
      if (lower.includes("vdo.ninja") && !lower.includes("cleanoutput")) {
        cleanEmbedUrl += (rawUrl.includes("?") ? "&" : "?") + "cleanoutput&autoplay&transparent";
      }
      return NextResponse.json({
        protocol: "webrtc-iframe",
        embedUrl: cleanEmbedUrl,
        browserDirect: true,
        bridgeRequired: false,
        message:
          "VDO.Ninja / remote WebRTC camera connected live in the DRIX Program Monitor."
      });
    }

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
        ? "IP / Mobile MJPEG camera stream connected."
        : isHls
          ? "HLS (.m3u8) network stream connected."
          : "HTTP video stream connected."
    });
  }

  return NextResponse.json(
    {
      error:
        "Unsupported URL. Paste a VDO.Ninja link (https://vdo.ninja/?view=...), IP camera MJPEG URL (http://ip:4747/video), rtsp://, or ndi://."
    },
    { status: 400 }
  );
}
