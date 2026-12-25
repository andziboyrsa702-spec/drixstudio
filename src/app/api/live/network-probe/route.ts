import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const STAGE_1_BYTES = 192 * 1024;
const STAGE_2_BYTES = 512 * 1024;
const PROBE_TIMEOUT_MS = 4500;
const INTERNET_PROBE_COOLDOWN_MS = 1800;

let lastInternetProbeAt = 0;
let lastInternetProbeCache: {
  ok: boolean;
  uploadMbps: number | null;
  rttMs: number | null;
  bytesTested: number;
  elapsedMs: number;
  source: "cloudflare-up" | "rtt-only" | "unreachable";
  ts: number;
} | null = null;

async function measureRtt(url: string, timeoutMs = 2500): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();
  try {
    await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal
    });
    return Math.max(1, Math.round(performance.now() - start));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function measureCloudflareUpload(byteCount: number): Promise<{ ok: boolean; elapsedMs: number; mbps: number | null; timedOut: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const payload = new Uint8Array(byteCount);
  const start = performance.now();
  try {
    const res = await fetch("https://speed.cloudflare.com/__up", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/octet-stream" },
      body: payload,
      signal: controller.signal
    });
    const elapsedMs = Math.max(1, performance.now() - start);
    if (!res.ok) return { ok: false, elapsedMs, mbps: null, timedOut: false };
    const mbps = (byteCount * 8) / (elapsedMs / 1000) / 1_000_000;
    return { ok: true, elapsedMs: Math.round(elapsedMs), mbps, timedOut: false };
  } catch (err) {
    const elapsedMs = Math.max(1, Math.round(performance.now() - start));
    const timedOut = err instanceof Error && err.name === "AbortError";
    if (timedOut) {
      // Conservative upper-bound estimate when a small probe times out on a very poor link.
      const fallbackMbps = Math.max(0.15, (byteCount * 8) / (PROBE_TIMEOUT_MS / 1000) / 1_000_000 * 0.5);
      return { ok: false, elapsedMs, mbps: fallbackMbps, timedOut: true };
    }
    return { ok: false, elapsedMs, mbps: null, timedOut: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "ping";

  if (mode !== "internet") {
    return NextResponse.json(
      { ok: true, ts: Date.now() },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const now = Date.now();
  if (lastInternetProbeCache && now - lastInternetProbeAt < INTERNET_PROBE_COOLDOWN_MS) {
    return NextResponse.json(lastInternetProbeCache, {
      headers: { "Cache-Control": "no-store" }
    });
  }

  // Measure real external RTT + upload throughput (crucial when running on localhost / Desktop app).
  const rttMs =
    (await measureRtt("https://www.youtube.com/generate_204")) ??
    (await measureRtt("https://clients3.google.com/generate_204"));

  const stage1 = await measureCloudflareUpload(STAGE_1_BYTES);
  let uploadMbps: number | null = stage1.mbps;
  let bytesTested = stage1.ok || stage1.timedOut ? STAGE_1_BYTES : 0;
  let elapsedMs = stage1.elapsedMs;
  const source: "cloudflare-up" | "rtt-only" | "unreachable" = stage1.ok ? "cloudflare-up" : rttMs !== null ? "rtt-only" : "unreachable";

  // If the first lightweight burst finishes quickly, run one larger burst for broadband accuracy.
  if (stage1.ok && stage1.elapsedMs < 550) {
    const stage2 = await measureCloudflareUpload(STAGE_2_BYTES);
    if (stage2.ok && stage2.mbps !== null) {
      uploadMbps = stage2.mbps;
      bytesTested = STAGE_2_BYTES;
      elapsedMs = stage2.elapsedMs;
    } else if (stage2.timedOut && stage2.mbps !== null) {
      uploadMbps = Math.min(uploadMbps ?? stage2.mbps, stage2.mbps);
    }
  }

  const result = {
    ok: uploadMbps !== null || rttMs !== null,
    uploadMbps: uploadMbps !== null ? Number(uploadMbps.toFixed(2)) : null,
    rttMs,
    bytesTested,
    elapsedMs,
    source,
    ts: Date.now()
  };

  lastInternetProbeAt = Date.now();
  lastInternetProbeCache = result;
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" }
  });
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ ok: false, error: "Probe payload too large." }, { status: 413 });
    }
  }

  const reader = request.body?.getReader();
  let bytes = 0;
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_UPLOAD_BYTES) {
          await reader.cancel();
          return NextResponse.json({ ok: false, error: "Probe payload too large." }, { status: 413 });
        }
      }
    } catch {
      return NextResponse.json({ ok: false, error: "Probe upload interrupted." }, { status: 400 });
    }
  }

  const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
  return NextResponse.json(
    { ok: true, bytes, elapsedMs, receivedAt: Date.now() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
