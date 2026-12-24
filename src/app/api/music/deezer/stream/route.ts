import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAllowedDeezerAudioUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    if (parsed.port && parsed.port !== "443") return null;
    if (!/^[a-z0-9.-]*\.dzcdn\.net$/i.test(parsed.hostname)) return null;
    if (!parsed.pathname.toLowerCase().includes(".mp3")) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("url") || "";
  const safeUrl = isAllowedDeezerAudioUrl(raw);
  if (!safeUrl) {
    return NextResponse.json({ error: "Invalid audio preview address." }, { status: 400 });
  }

  try {
    const upstream = await fetch(safeUrl.toString(), {
      headers: { "User-Agent": "DRIX-Studio/1.0" },
      signal: AbortSignal.timeout(12000)
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: "This audio preview expired. Please search again." }, { status: 502 });
    }
    const bytes = await upstream.arrayBuffer();
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return NextResponse.json({ error: "Could not stream this preview right now." }, { status: 502 });
  }
}
