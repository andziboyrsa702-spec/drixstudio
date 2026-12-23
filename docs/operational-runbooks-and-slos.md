# DRIX STUDIO — Operational Runbooks, SLOs & Scalability Architecture

## 1. Proposed Service-Level Objectives (Subject to Live Load Testing)

These are **engineering targets**, not guaranteed claims of capacity. Run `scripts/load-test-harness.mjs` against a staging deployment to measure real throughput.

| Signal | Proposed Target | How Measured |
| --- | --- | --- |
| Common UI interaction | < 100 ms | Browser Performance API |
| Dashboard navigation | < 2,000 ms | Server render + client hydration |
| Collaboration update | < 500 ms | Supabase Realtime channel round-trip |
| Save acknowledgement | < 1,000 ms | `PUT /api/settings/preferences` / `/api/podcast/session` |
| Web health probe | < 500 ms DB ping | `GET /api/health` |
| Render worker isolation | Zero UI main-thread blocking | `worker/src/index.ts` durable queue |

## 2. Scaling & Capacity Principles

- **Stateless Web Tier:** Next.js App Router runs behind horizontal replicas (`Dockerfile.web`, `railway.web.json`). Never store durable jobs in process memory for multi-instance production.
- **Durable Worker Queue:** `public.render_jobs` uses atomic claim RPCs with heartbeats and bounded retries. Scale worker replicas horizontally as queue depth grows.
- **Storage & Signed URLs:** Always batch `createSignedUrls()` server-side rather than N+1 loops. Use TUS resumable uploads for large media.
- **Database & RLS:** Index foreign keys and filter predicates (`project_id`, `created_at desc`, partial queue index `where status = 'queued'`). Monitor PostgreSQL connection pool saturation (Supavisor / PgBouncer) before adding web replicas.

## 3. Incident Runbooks

### Worker Queue Stalled
1. Probe worker health endpoint (`WORKER_HEALTH_PORT`, default `8080`).
2. Confirm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `WORKER_ID` are set.
3. Restart the worker container; stale job leases recover automatically.
4. Check `render_jobs.error_message` and verify `usage_reservation_id` refunds for failed runs.

### High Database Latency / 5xx Spike
1. Probe `GET /api/health` and inspect `dbLatencyMs`.
2. Inspect active long-running queries and pool exhaustion in Supabase Dashboard.
3. Pause non-essential batch render triggers until latency drops below 500 ms.

### Compromised Share Link or Token Leak
1. Open the project Share Modal and click **Revoke** immediately (sets `revoked_at`, instant server denial).
2. Review `project_share_events` for suspicious access timestamps.
3. Regenerate a new token only if ongoing access is required; enable password protection or named email allowlist.
