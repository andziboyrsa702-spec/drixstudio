"use client";

import { useEffect, useState } from "react";
import { Loader2, Music, Play, Search } from "lucide-react";

export type DeezerTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  previewUrl: string;
  link: string;
};

const QUICK_GENRES = [
  "Amapiano",
  "Afro House",
  "SA Gospel",
  "Maskandi",
  "Football Anthem",
  "Corporate Business",
  "Hip Hop Beat",
  "Podcast Jazz",
  "Cinema Trailer",
  "News Intro"
];

export function DeezerMusicPicker({
  activeTrackId,
  onSelectTrack
}: {
  activeTrackId?: string;
  onSelectTrack: (track: DeezerTrack) => Promise<void> | void;
}) {
  const [query, setQuery] = useState("Amapiano");
  const [tracks, setTracks] = useState<DeezerTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function runSearch(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/music/deezer?q=${encodeURIComponent(trimmed)}&limit=10`);
      const data = (await res.json()) as { tracks?: DeezerTrack[]; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not load tracks from Deezer right now.");
        setTracks([]);
        return;
      }
      setTracks(data.tracks ?? []);
      if ((data.tracks ?? []).length === 0) setError("No preview tracks matched that search.");
    } catch {
      setError("Could not reach the music catalog right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void runSearch("Amapiano");
  }, []);

  return (
    <div className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-white">
          <Music className="h-3 w-3 text-[#ff453a]" /> Deezer Music API (Live)
        </span>
        <span className="font-mono text-[9px] text-[#71717a]">30s MP3 Previews</span>
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          void runSearch(query);
        }}
        className="flex gap-1.5"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search Kabza, Gospel, Business…"
            className="h-7 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-6.5 pr-2 text-[11px] text-white"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-7 rounded bg-[#d11a2a] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer"
        >
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Find"}
        </button>
      </form>

      <div className="flex flex-wrap gap-1">
        {QUICK_GENRES.map(tag => (
          <button
            key={tag}
            type="button"
            onClick={() => {
              setQuery(tag);
              void runSearch(tag);
            }}
            className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium cursor-pointer ${
              query.toLowerCase() === tag.toLowerCase()
                ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white"
                : "border-white/[0.08] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {error && <p className="text-[10px] text-[#ff453a]">{error}</p>}

      <div className="max-h-52 space-y-1 overflow-y-auto pr-0.5">
        {tracks.map(t => {
          const isActive = activeTrackId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={async () => {
                setBusyId(t.id);
                try {
                  await onSelectTrack(t);
                } finally {
                  setBusyId(null);
                }
              }}
              className={`flex w-full items-center gap-2 rounded border p-1.5 text-left transition cursor-pointer ${
                isActive ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.11]"
              }`}
            >
              {t.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.coverUrl} alt="" className="h-8 w-8 shrink-0 rounded object-cover" />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]">
                  <Music className="h-3.5 w-3.5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[10.5px] font-semibold text-white">{t.title}</div>
                <div className="truncate text-[9.5px] text-[#a1a1aa]">{t.artist}</div>
              </div>
              <span className="shrink-0 text-[#f5f5f7]">
                {busyId === t.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[9px] leading-snug text-[#71717a]">
        Live previews via Deezer API (30s audition). Use licensed audio or built-in CC BY 4.0 tracks for public distribution.
      </p>
    </div>
  );
}
