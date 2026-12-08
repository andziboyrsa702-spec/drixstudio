# DRIX STUDIO

A professional production workspace for video, podcast and audio workflows.

## Stack

- Next.js App Router, React and TypeScript
- Supabase Auth, Postgres, Storage and Row Level Security
- Tailwind CSS
- Dedicated Node.js/FFmpeg render worker (containerized)

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Apply database migrations to the intended Supabase project with the Supabase CLI:
   `supabase link --project-ref YOUR_PROJECT_REF`
   then `supabase db push`.
6. Run `npm run dev`.

Never put a Supabase service-role key in browser code or a `NEXT_PUBLIC_` variable.

## Current implementation

- Production workspace landing page.
- Supabase email/password registration, sign-in and sign-out.
- Authenticated project creation and listing.
- Private project media bucket with project-role-based Storage policies.
- Media Library at `/media`: authenticated users can upload image, video and audio files to projects, view metadata, and open files through short-lived signed URLs.
- Browser uploads are currently limited to 100 MB per file. Larger resumable uploads are not implemented.
- Video editor foundation: source preview, clip ordering, trim points and saved timeline metadata.
- Authenticated export queue API and private export bucket.
- FFmpeg worker source, Dockerfile and atomic database queue-claim RPC. The worker streams source media downloads to bounded temporary disk files and streams completed MP4 uploads to private Supabase Storage. It supports the current linear video-clip timeline and produces normalized H.264/AAC MP4 files, preserving source audio and inserting silence where a source has no audio.

## Render worker

The worker is a separate service and must be deployed independently from the Next.js app. See [worker/README.md](worker/README.md) and [docs/render-worker-contract.md](docs/render-worker-contract.md). Configure its server-only Supabase credentials in the worker host's secret manager. Do not commit worker secrets.

The dedicated Railway worker service is now deployed on the `main` branch and confirmed online with one running replica. Its startup event is verified. A complete authenticated render-and-upload test using real project media is still pending; do not treat production export as verified until that test passes.

## Supabase migrations

Migrations are in `supabase/migrations`. Apply migrations 001–011 in order to the intended project. The live DRIX STUDIO Supabase project has migrations 001–011 applied. Project authorization helper functions live in a non-exposed `private` schema; the public API schema does not expose them as RPC endpoints. The app does not automatically apply migrations.

## Current limitations

The current editor saves a simple linear sequence. Transitions, overlays, captions, separate audio tracks, effects, multi-camera editing, waveform editing, podcast recording, transcription, automated shorts, social publishing integrations, resumable large-file uploads, team collaboration and billing are not implemented yet. The FFmpeg worker code has not yet been deployed or verified against production media and storage.

## Verification

CI runs the web app's TypeScript, lint and production build checks, plus the render worker TypeScript build. Run `npm run lint` and `npm run build` locally in the repository root. To build the worker locally, run `npm install && npm run build` from `worker/`.
