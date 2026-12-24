import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DeezerRawTrack = {
  id?: number;
  title?: string;
  duration?: number;
  preview?: string;
  link?: string;
  artist?: { name?: string };
  album?: { title?: string; cover_medium?: string; cover_small?: string };
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get("q") || "amapiano").trim().slice(0, 80);
  const query = rawQuery.length > 0 ? rawQuery : "amapiano";
  const limitRaw = Number(searchParams.get("limit") || "12");
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(20, Math.round(limitRaw))) : 12;

  try {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "DRIX-Studio/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) {
      return NextResponse.json({ error: "Music search is temporarily unavailable. Please try again." }, { status: 502 });
    }
    const json = (await res.json()) as { data?: DeezerRawTrack[] };
    const tracks = (json.data ?? [])
      .filter(t => typeof t.preview === "string" && /^https:\/\/[a-z0-9.-]*dzcdn\.net\//i.test(t.preview))
      .map(t => ({
        id: String(t.id ?? ""),
        title: (t.title || "Untitled Track").slice(0, 120),
        artist: (t.artist?.name || "Unknown Artist").slice(0, 100),
        album: (t.album?.title || "").slice(0, 100),
        duration: Number(t.duration || 0),
        coverUrl:
          typeof t.album?.cover_medium === "string" && /^https:\/\/[a-z0-9.-]*dzcdn\.net\//i.test(t.album.cover_medium)
            ? t.album.cover_medium
            : typeof t.album?.cover_small === "string" && /^https:\/\/[a-z0-9.-]*dzcdn\.net\//i.test(t.album.cover_small)
              ? t.album.cover_small
              : "",
        previewUrl: t.preview!,
        link: typeof t.link === "string" && /^https:\/\/www\.deezer\.com\//i.test(t.link) ? t.link : ""
      }));

    return NextResponse.json(
      { query, count: tracks.length, tracks },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=120" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not reach the music catalog right now. You can still use built-in studio tracks or upload your own MP3." },
      { status: 502 }
    );
  }
}
