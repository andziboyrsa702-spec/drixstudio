# DRIX STUDIO

Professional production workspace for video, podcast and audio workflows.

## Current milestone: foundation

This repository starts as a clean-slate Next.js application. The first milestone establishes:

- Next.js App Router, React and TypeScript
- A serious dark production-workspace shell (not a mock editor)
- Supabase browser/server clients and session refresh middleware
- Initial database schema for profiles, projects, project membership and media metadata
- Private Supabase Storage bucket definition and baseline access policies
- Environment-variable template and deployment-safe secret handling

## Requirements

- Node.js 20.9+
- npm
- A Supabase project

## Local development

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Start the app: `npm run dev`

The app shell can be viewed without Supabase credentials. Auth and database features require the environment values.

## Supabase setup

Install the Supabase CLI, authenticate, link this repository to the intended project, inspect the migration, then apply it:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Do not run migrations against a production project until the SQL has been reviewed and a backup/restore plan is available. Never place a service-role key in browser code or any `NEXT_PUBLIC_*` variable.

## Build principles

- No fake editor controls: a feature is exposed only when its workflow exists.
- Heavy video/audio processing runs in isolated workers, not request handlers.
- Uploads use private storage and server-side authorization.
- Database access is protected by row-level security.
- Every production feature requires tests, error states and documented operational requirements.

## Roadmap

1. Foundation and secure project/media data
2. Authentication, project creation and media ingestion
3. Non-destructive timeline editing and preview
4. Podcast multicam and audio engineering
5. Captions, transcription and highlight generation
6. Shorts/reframing and brand assets
7. Export workers, publishing integrations and team collaboration
8. Security review, automated tests and cloud deployment
