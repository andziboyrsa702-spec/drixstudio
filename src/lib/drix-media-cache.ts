/**
 * DRIX STUDIO — Persistent Local Media Cache & RAM Blob Prefetcher
 *
 * Eliminates repeated Supabase Storage range-stream downloads and "Loading stream…" stalls:
 * 1. Stores each downloaded video asset in browser Cache Storage under a stable assetId key
 *    (bypassing Supabase's changing `?token=` query string so reloads stay instant).
 * 2. Promotes cached media into local in-memory `blob:` URLs (`0ms` seek, `0ms` cut switch,
 *    `0` CORS errors for waveforms, thumbnails, optical tracking, and Auto Captions WAV decode).
 */

const CACHE_NAME = "drix-media-v1";
const MAX_CACHED_BYTES = 180 * 1024 * 1024; // 180 MB safety cap per clip
const MAX_CACHE_ENTRIES = 16;

const memoryBlobUrlByAsset = new Map<string, string>();
const inflightByAsset = new Map<string, Promise<string | null>>();

export function buildMediaCacheKey(assetId: string): string {
  const safe = assetId.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `https://drix-local.cache/media/${safe}`;
}

/**
 * Orders timeline video assets for background RAM prefetching:
 * prioritized by selected clip first, then chronological V1 playback order, then V2/V3.
 */
export function selectPrefetchAssetOrder(
  clips: Array<{ id: string; assetId: string; url: string; trackId: string; startTime: number; matteColor?: string }>,
  selectedId: string
): Array<{ assetId: string; url: string }> {
  const seen = new Set<string>();
  const ordered: Array<{ assetId: string; url: string }> = [];
  const push = (c: { assetId: string; url: string; matteColor?: string } | undefined) => {
    if (!c || c.matteColor || !c.assetId || !c.url || seen.has(c.assetId)) return;
    seen.add(c.assetId);
    ordered.push({ assetId: c.assetId, url: c.url });
  };

  push(clips.find(c => c.id === selectedId));
  const v1 = clips.filter(c => c.trackId === "V1").sort((a, b) => a.startTime - b.startTime);
  for (const c of v1) push(c);
  const others = clips.filter(c => c.trackId !== "V1").sort((a, b) => a.startTime - b.startTime);
  for (const c of others) push(c);
  return ordered;
}

export function getCachedLocalMediaUrl(assetId: string): string | null {
  return memoryBlobUrlByAsset.get(assetId) ?? null;
}

export function registerLocalMediaBlobUrl(assetId: string, blobUrl: string): void {
  if (!assetId || !blobUrl.startsWith("blob:")) return;
  memoryBlobUrlByAsset.set(assetId, blobUrl);
}

/**
 * Checks ONLY memory and local browser CacheStorage (0 network traffic, < 15ms SSD hit).
 */
export async function readLocalMediaCacheOnly(assetId: string): Promise<string | null> {
  if (!assetId) return null;
  const mem = memoryBlobUrlByAsset.get(assetId);
  if (mem) return mem;
  if (typeof window === "undefined" || !("caches" in window)) return null;
  try {
    const cache = await window.caches.open(CACHE_NAME);
    const hit = await cache.match(buildMediaCacheKey(assetId));
    if (hit && hit.ok) {
      const blob = await hit.blob();
      if (blob.size > 0) {
        const localUrl = URL.createObjectURL(blob);
        memoryBlobUrlByAsset.set(assetId, localUrl);
        return localUrl;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Fetches a media asset once into browser CacheStorage + local RAM `blob:` URL.
 * Subsequent calls (even after full page reload with new Supabase signed URLs) return
 * the local `blob:` URL in milliseconds without touching the network.
 */
export async function ensureLocalMediaBlobUrl(assetId: string, remoteUrl: string): Promise<string | null> {
  if (!assetId || !remoteUrl) return null;
  if (remoteUrl.startsWith("blob:")) {
    memoryBlobUrlByAsset.set(assetId, remoteUrl);
    return remoteUrl;
  }
  const existing = memoryBlobUrlByAsset.get(assetId);
  if (existing) return existing;

  const inflight = inflightByAsset.get(assetId);
  if (inflight) return inflight;

  const task = (async (): Promise<string | null> => {
    if (typeof window === "undefined") return null;
    const cacheKey = buildMediaCacheKey(assetId);

    // 1. Check persistent local Cache Storage first (survives page reloads & token rotations!)
    if ("caches" in window) {
      try {
        const cache = await window.caches.open(CACHE_NAME);
        const hit = await cache.match(cacheKey);
        if (hit && hit.ok) {
          const blob = await hit.blob();
          if (blob.size > 0) {
            const localUrl = URL.createObjectURL(blob);
            memoryBlobUrlByAsset.set(assetId, localUrl);
            return localUrl;
          }
        }
      } catch {
        // Cache API unavailable (e.g. restricted context) — proceed to RAM fetch
      }
    }

    // 2. Single network fetch -> store in CacheStorage + promote to RAM blob: URL
    try {
      const res = await fetch(remoteUrl, { mode: "cors" });
      if (!res.ok) return null;
      const lenHeader = Number(res.headers.get("content-length") || 0);
      if (lenHeader > MAX_CACHED_BYTES) return null;
      const blob = await res.blob();
      if (blob.size === 0 || blob.size > MAX_CACHED_BYTES) return null;

      if ("caches" in window) {
        try {
          const cache = await window.caches.open(CACHE_NAME);
          const keys = await cache.keys();
          if (keys.length >= MAX_CACHE_ENTRIES) {
            for (const oldReq of keys.slice(0, keys.length - MAX_CACHE_ENTRIES + 1)) {
              await cache.delete(oldReq);
            }
          }
          await cache.put(
            cacheKey,
            new Response(blob, {
              headers: { "Content-Type": blob.type || "video/mp4" }
            })
          );
        } catch {
          // Quota full or private mode — RAM blob URL still works immediately!
        }
      }

      const localUrl = URL.createObjectURL(blob);
      memoryBlobUrlByAsset.set(assetId, localUrl);
      return localUrl;
    } catch {
      return null;
    }
  })().finally(() => {
    inflightByAsset.delete(assetId);
  });

  inflightByAsset.set(assetId, task);
  return task;
}
