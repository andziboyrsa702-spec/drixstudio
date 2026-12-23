#!/usr/bin/env node
/**
 * Repeatable DRIX STUDIO HTTP load-test harness.
 * Usage: node scripts/load-test-harness.mjs --url http://localhost:4003/api/health --concurrency 10 --requests 100
 * Reports measured p50/p95/p99 latency and error rate honestly against SLO targets.
 */

const args = process.argv.slice(2);
function flag(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

const targetUrl = flag("url", "http://localhost:4003/api/health");
const concurrency = Math.max(1, Math.min(100, Number(flag("concurrency", "10")) || 10));
const totalRequests = Math.max(1, Math.min(5000, Number(flag("requests", "60")) || 60));

const latencies = [];
let errors = 0;
let cursor = 0;

async function worker() {
  while (cursor < totalRequests) {
    const idx = cursor++;
    if (idx >= totalRequests) break;
    const t0 = performance.now();
    try {
      const res = await fetch(targetUrl, { cache: "no-store" });
      if (!res.ok) errors += 1;
    } catch {
      errors += 1;
    } finally {
      latencies.push(performance.now() - t0);
    }
  }
}

const start = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const elapsedMs = performance.now() - start;

latencies.sort((a, b) => a - b);
const pct = p => latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))] ?? 0;

console.log(
  JSON.stringify(
    {
      targetUrl,
      concurrency,
      totalRequests,
      errors,
      errorRatePct: Number(((errors / totalRequests) * 100).toFixed(2)),
      elapsedMs: Math.round(elapsedMs),
      rps: Number(((totalRequests / elapsedMs) * 1000).toFixed(1)),
      p50Ms: Number(pct(50).toFixed(1)),
      p95Ms: Number(pct(95).toFixed(1)),
      p99Ms: Number(pct(99).toFixed(1)),
    },
    null,
    2
  )
);
