# DRIX STUDIO

Professional production workspace for video, podcast and audio workflows.

## Current milestone: application foundation

- Next.js App Router, React and TypeScript.
- Professional dark production-workspace shell.
- Supabase SSR browser/server clients and session refresh middleware.
- Supabase email/password registration and sign-in.
- Authenticated project listing and project creation.
- Initial schema for profiles, projects, project membership and media metadata.
- Private media bucket with project-role upload policies.
- Environment template and GitHub Actions validation workflow.

## Requirements

- Node.js 20.9+
- npm
- Supabase project

## Local development

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Start: `npm run dev`

The public workspace shell loads without Supabase configuration. Authentication and project data require valid environment values and an applied database migration.

## Supabase setup

Install the Supabase CLI, authenticate, link this repository to the intended project, inspect migrations, then apply them:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The migrations create application tables, RLS policies, an auth profile trigger and a private `project-media` bucket. Do not apply to a production database without reviewing the SQL and arranging a backup/restore plan.

Never put a service-role key in browser code or a `NEXT_PUBLIC_*` variable.

## Current routes

- `/` — public workspace introduction
- `/login` — sign in and create account
- `/projects` — authenticated project library and project creation

## Engineering rules

- No fake editor controls: expose a feature only when its workflow exists.
- Heavy video/audio processing runs in isolated workers, not request handlers.
- Uploads use private storage and project-level authorization.
- Database access is protected by row-level security.
- Every production feature requires tests, error states and documented operational requirements.

## Roadmap

1. Foundation, authentication, project and media data
2. Media ingestion and library
3. Non-destructive timeline editing and preview
4. Podcast multicam and audio engineering
5. Captions, transcription and highlight generation
6. Shorts/reframing and brand assets
7. Export workers, publishing integrations and team collaboration
8. Security review, automated tests and cloud deployment
