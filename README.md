# DRIX STUDIO

A professional production workspace for video, podcast and audio workflows.

## Stack

- Next.js App Router, React and TypeScript
- Supabase Auth, Postgres, Storage and Row Level Security
- Tailwind CSS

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
- Browser uploads are currently limited to 100 MB per file. Larger resumable uploads and background media processing are not implemented yet.

## Supabase migrations

Migrations are in `supabase/migrations`. Apply them in order to the intended project. The app does not automatically apply migrations.

## Current limitations

The video editor, podcast recording, audio processing, transcription, automated shorts, publishing integrations, background FFmpeg workers, resumable large-file uploads and billing are not implemented yet. Do not treat planned modules as working features.

## Verification

Run `npm run lint` and `npm run build` locally or through CI after installing dependencies and configuring the required environment variables.
