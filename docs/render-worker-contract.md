# DRIX STUDIO render worker contract

## Current boundary

The application can create durable render jobs from a saved project timeline. The FFmpeg worker is deployed as a dedicated Railway service from `main`; its container build and startup event have been verified. A full authenticated render-and-upload against real project media has not yet been verified. The UI/API must never report a finished export or fabricated progress.

Supabase Edge Functions should enqueue or coordinate work, not run long FFmpeg transcodes. Run FFmpeg in a dedicated worker/container with controlled CPU, memory, disk, concurrency, and time limits.

## Queue contract

1. Poll or claim rows in `public.render_jobs` where `status = 'queued'`, ordered by `created_at`.
2. Claim atomically through `claim_render_job` so two workers cannot process the same job. The RPC increments `attempt_count`; abandoned running jobs become eligible for retry after a three-hour lease, with a maximum of three attempts.
3. Read `project_id` and the immutable `input_timeline` snapshot. Resolve each referenced media asset through `public.media_assets`; verify it belongs to the same project.
4. Obtain short-lived signed download URLs for source objects in the private `project-media` bucket. Stream each response to bounded temporary disk storage; do not buffer whole source files in process memory or make source media public.
5. Validate every clip reference and trim range. Reject missing, cross-project, unsupported, or malformed inputs as failed jobs.
6. Render to MP4 using FFmpeg in isolated temporary storage. Never interpolate user-provided strings into a shell command; pass arguments as an argv array.
7. Stream the completed file from disk into the private `project-exports` bucket under `<project-uuid>/<job-uuid>.mp4`; do not read the entire export into memory.
8. Update the job using a server-only Supabase service-role credential: set `status = 'succeeded'`, `progress = 100`, output path/MIME/size, and `finished_at`. On error, set `status = 'failed'`, a safe user-facing `error_message`, and `finished_at`.
9. Clean temporary files and signed URLs. Apply retry limits and make uploads/updates idempotent. Migration 007 recovers abandoned jobs after the lease expires and marks jobs failed after the retry limit. Migration 011 moves project-membership and role-check helpers into a non-exposed `private` schema so they remain usable by RLS policies without appearing as public RPC endpoints.

## Security requirements

- The service-role key exists only in the worker's secret manager/environment. Never expose it in Next.js client bundles, browser requests, logs, or repository files.
- Browser users may read jobs for projects they belong to and enqueue jobs only as project owners/editors. Authenticated users intentionally have no update policy for job status, progress, or output fields.
- Worker updates must validate that the job and all source assets belong to the same project.
- Downloads must be generated server-side as short-lived signed URLs after checking project membership.
- Enforce upload size, duration, resolution, codec, concurrency, and processing-time limits before and during rendering.

## Timeline format currently saved by the editor

The editor currently persists an array of objects shaped like:

```json
[
  { "assetId": "media_assets UUID", "trimStart": 0, "trimEnd": 12.5 }
]
```

This is a first editing milestone, not a complete interchange format. It does not yet describe transitions, overlays, audio mixing, captions, effects, or multi-track timing. The worker must reject unsupported features rather than silently produce an inaccurate result.

## Required worker tests before production export is declared verified

- Atomic claim under concurrent workers.
- Unauthorized and cross-project asset references.
- Missing source objects, expired signed URLs, and interrupted streaming downloads.
- Invalid trim values and zero-length clips.
- FFmpeg process timeout, crash, and disk exhaustion.
- Upload interruption and duplicate retry.
- Accurate progress reporting and terminal-state transitions.
- Private export download authorization.
