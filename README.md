# DRIX STUDIO

Professional video editing, podcast production, audio engineering, short-form reframing and publishing workspace.

## Architecture & Stack

- **Frontend:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide icons, Web Audio API DSP
- **Backend & Storage:** Supabase Auth, PostgreSQL, Private Storage (`project-media`, `project-exports`), Row Level Security (`private.*` helpers)
- **Media Rendering:** Containerized Node.js + FFmpeg worker (`worker/`) with atomic PostgreSQL queue claiming (`claim_render_job`)

## Primary Studio Modules

1. **Dashboard (`/`)** — Production overview, real telemetry (projects, media storage, render queue), recent exports with signed downloads, quick launch.
2. **Projects (`/projects`)** — Project creation with production type (Podcast, Standard Video, Social, Audio, Interview, Documentary, Custom), resolution (`720p`–`4K`), FPS (`24`–`60`), aspect ratio (`16:9`, `9:16`, `4:5`, `1:1`), search, filtering, status management and deletion.
3. **Video Editor (`/editor`, `/editor/[projectId]`)** — Full-viewport broadcast NLE with Media Pool, inline uploads, Program Monitor with aspect/safe-title guides, frame stepping, continuous multi-clip sequence playback, live Transform & Color Grading (presets + sliders), V2 Transparent Logo Overlay, A2 Music track with auto-ducking, synchronized Captions with `.SRT`/`.VTT` export, multi-track timeline (`V2`, `V1`, `A1`, `A2`, `CC`), markers, undo/redo, Supabase persistence and FFmpeg MP4 export queue.
4. **Audio Studio (`/audio`)** — Real-time Web Audio API mastering chain (High-Pass filter, 3-band EQ, Dynamics Compressor, Gain, Pan, Fades), decoded PCM waveform canvas, live RMS/Peak VU meter and offline 48 kHz `.wav` master export.
5. **Podcast Studio (`/podcast`)** — 3-camera angle assignment, live keyboard (`1`/`2`/`3`) switching, Active Speaker / 2-Up Split / PiP layouts, lower-third speaker titles and direct cut-list handoff to the Video Editor.
6. **Shorts Factory (`/shorts`)** — Real Web Audio RMS energy peak scanner for highlight detection, `9:16`/`4:5`/`1:1` focal pan/zoom reframing, hook overlay, candidate approve/reject queue and timeline export.
7. **Brand Library (`/brand`)** — Transparent PNG/WebP logo management with alpha checkerboard verification, brand palette profiles, watermark placement and broadcast lower-third preview.
8. **Media Library (`/media`)** — Drag-and-drop multi-file uploader with validation and cancellation, Grid/List views, search & filtering, inline Video/Audio/Alpha-Image preview inspector, asset rename and deletion.
9. **Publishing Centre (`/publishing`)** — Validated MP4 master deliverables, official OAuth environment readiness status (YouTube, TikTok, Instagram, Facebook — zero simulated uploads) and downloadable release metadata kits.
10. **Templates (`/templates`)** — One-click creation of pre-configured production sequences.
11. **Team Workspace (`/team`)** — Project ownership, RLS role permissions matrix (`Owner`, `Editor`, `Viewer`) and pipeline activity feed.
12. **Settings (`/settings`)** — Operator profile editing (`profiles`) and infrastructure diagnostics.
13. **Billing & Usage (`/billing`)** — Real storage and render usage metrics backed by central entitlement definitions (`src/lib/entitlements.ts`).

## Local Setup

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Push database migrations (`001`–`012`) via Supabase CLI:
   `supabase link --project-ref YOUR_PROJECT_REF`
   `supabase db push`
5. Start locally with `npm run dev`.

## Verification

- `npm run typecheck` — Strict TypeScript check
- `npm run lint` — ESLint check
- `npm test` — Automated domain unit tests (timecode, project specs, SRT/VTT export, color filter CSS, entitlements)
- `npm run build` — Production Next.js build

## Outstanding External Integrations (Require Credentials)

- **Direct Social API Publishing:** Configure `YOUTUBE_CLIENT_ID`/`SECRET`, `TIKTOK_CLIENT_KEY`/`SECRET`, `META_APP_ID`/`SECRET`.
- **Automated Cloud Speech-to-Text & Diarization:** Configure `DEEPGRAM_API_KEY` or `OPENAI_API_KEY` on backend worker endpoints.
- **Stripe Subscription Checkout:** Configure `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- **Resumable >100 MB Uploads:** Wire TUS resumable uploads to Supabase Storage for multi-gigabyte raw cinema files.


## Desktop application

DRIX STUDIO Desktop 1.3.0 packages the standalone Next.js server and Electron shell together. End users do not need the source repository or a separate Node.js install. It includes native recent-project and workspace-folder menus, local media selection, desktop preferences, first-run setup, update checks and renderer recovery.

Build the Windows portable app from the repository root with:

```powershell
npm install
npm install --prefix desktop
npm run desktop:package
```

Use `npm run desktop:release:win` for the Windows NSIS installer. See [desktop/README.md](desktop/README.md) for macOS/Linux packaging, signing secrets, update publishing and troubleshooting. The app runtime is bundled; authentication, cloud projects, storage and cloud rendering still require the configured backend services and network access.

## Complete User Guide

The in-app guide is available at **Help & User Guide** in the workspace navigation or by pressing **F1** in the desktop application. The full Markdown manual is available at [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md). It covers every studio, production workflow, account area, desktop setup, keyboard shortcuts and troubleshooting.
