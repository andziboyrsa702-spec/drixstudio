# DRIX STUDIO FFmpeg worker

This is a separately deployed, containerized worker. It is not started by the Next.js
web app and is not deployed automatically by the repository CI workflow.

## Required secrets

- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY (worker only; never expose to the browser)
- WORKER_ID (unique stable name per worker instance)

Source media is fetched through short-lived signed URLs and streamed to bounded temporary disk files; rendered MP4 output is streamed from disk into the private export bucket. The worker enforces source and output byte limits while processing.

Optional settings: POLL_INTERVAL_MS (default 3000), MAX_CLIP_SECONDS (default 3600),
MAX_TOTAL_SECONDS (default 7200), MAX_SOURCE_BYTES (default 2 GiB),
MAX_OUTPUT_BYTES (default 2 GiB), FFMPEG_TIMEOUT_MS (default 2 hours),
TEMP_DIR (default operating-system temporary directory).

## Run locally

From the repository root:

```sh
cd worker
npm install
npm run build
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... WORKER_ID=local-worker npm start
```

FFmpeg and FFprobe must be installed and available on PATH.

## Railway deployment

The repository root contains `railway.json`, which points Railway at `worker/Dockerfile` while keeping the repository root as the Docker build context. Create a Railway service from this GitHub repository and deploy the `main` branch. Do not configure a public domain or HTTP health check: this is a background queue worker, not a web server.

Set these service variables in Railway's private Variables panel:

- `SUPABASE_URL` — the project URL.
- `SUPABASE_SERVICE_ROLE_KEY` — the Supabase service-role secret; keep it only in Railway and never commit or expose it to the web app.
- `WORKER_ID` — a unique identifier such as `drix-render-worker-1`.

Optional resource controls: `MAX_SOURCE_BYTES`, `MAX_OUTPUT_BYTES`, `MAX_TOTAL_SECONDS`, `FFMPEG_TIMEOUT_MS`, `POLL_INTERVAL_MS`, and `TEMP_DIR`. Start with one worker instance and conservative limits; scale only after measuring memory, CPU, disk and export throughput.

## Container

Build from the repository root:

```sh
docker build -f worker/Dockerfile -t drix-studio-render-worker .
docker run --restart unless-stopped --env-file worker.env drix-studio-render-worker
```

Keep worker.env outside the repository and restrict access to it. Run one or more
instances; database row locking prevents two instances claiming the same queued job.

## Current rendering scope

The worker renders the editor's current linear sequence of video clips to H.264/AAC
MP4, normalizing picture size, frame rate and audio. It preserves source audio where
present and inserts silence for clips without an audio stream. Transitions, overlays,
captions, separate audio tracks, effects and multi-camera edits are not represented by
the current saved timeline and are not claimed as supported.

A successful worker run requires migrations 001–011 to have been
applied to the target Supabase project. No production worker is deployed by adding
these files to GitHub.
