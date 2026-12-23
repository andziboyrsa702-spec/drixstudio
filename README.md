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
6. **Shorts Factory (`/shorts`)** — Full-recording transcription and explainable transcript-based highlight ranking, 5/10/20 candidate generation, persisted candidate review and autosave, editable diarized captions with SRT export, `9:16`/`4:5`/`1:1`/`16:9` reframing, per-clip brand watermark and music mix, and approved-only FFmpeg worker rendering.
7. **Brand Library (`/brand`)** — Transparent PNG/WebP logo management with alpha checkerboard verification, brand palette profiles, watermark placement and broadcast lower-third preview.
8. **Media Library (`/media`)** — Drag-and-drop multi-file uploader with validation and cancellation, Grid/List views, search & filtering, inline Video/Audio/Alpha-Image preview inspector, asset rename and deletion.
9. **Publishing Centre (`/publishing`)** — Validated MP4 master deliverables, YouTube PKCE account connection and resumable upload flow when configured. TikTok, Instagram and Facebook remain manual-upload workflows.
10. **Templates (`/templates`)** — One-click creation of pre-configured production sequences.
11. **Team Workspace (`/team`)** — Project ownership, RLS role permissions matrix (`Owner`, `Editor`, `Viewer`) and pipeline activity feed.
12. **Settings (`/settings`)** — Operator profile editing (`profiles`) and infrastructure diagnostics.
13. **Billing & Usage (`/billing`)** — Real storage and render usage metrics backed by central entitlement definitions (`src/lib/entitlements.ts`).

## Design System & Typography

- **Palette:** Obsidian black (`#000000`), rail (`#070707`), surface (`#0e0e0e`), elevated (`#161616`), crisp white (`#f4f4f4`), neutral grey (`#a3a3a3`), controlled DRIX red (`#ed1c2b` / `#c91522`).
- **Typography (3 self-hosted roles in `/fonts/display-fonts.css`):**
  - `Inter` — UI chrome, navigation, forms, buttons, tables, filenames, descriptions
  - `Space Grotesk` — page, workspace and section headings
  - `IBM Plex Mono` — timecodes, frame numbers, bitrates, audio measurements, numerical metadata (`tabular-nums`)
  - Creative display fonts (`Bebas Neue`, `Oswald`, `Cormorant Garamond`, `Playfair Display`, `Montserrat`, `Syne`) are reserved strictly for Graphics Studio and Brand template canvases.

## Local Setup

1. Install Node.js 22.13 or newer (required by the current Electron rebuild toolchain).
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Ensure Supabase migrations through `20261223000600` are applied (all 27 checks — 3 private buckets + 24 tables — verified in hosted Supabase).
5. Start locally with `npm run dev` (or `npm run dev:turbo`).

## Verification

- `npm run typecheck` — Strict TypeScript check
- `npm run lint` — ESLint check
- `npm test` — Automated domain unit tests (timecode, project specs, SRT/VTT export, color filter CSS, entitlements)
- `npm run build` — Production Next.js build

## Outstanding External Integrations (Require Credentials)

- **Direct Social API Publishing:** Configure `YOUTUBE_CLIENT_ID`/`SECRET`, `TIKTOK_CLIENT_KEY`/`SECRET`, `META_APP_ID`/`SECRET`.
- **DRIX AI Core:** Configure `GROQ_API_KEY` and `GEMINI_API_KEY` server-side. Groq powers cloud transcription and fast assistant tasks; Gemini handles visual/editorial reasoning. See `docs/drix-ai-architecture.md`.
- **Stripe billing:** The production-readiness branch adds signed webhook processing and server-configured price mapping. Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_CREATOR`, `STRIPE_PRICE_ID_PROFESSIONAL`, and `STRIPE_PRICE_ID_STUDIO`; apply the new migration and complete Stripe test-mode delivery before enabling paid plans.
- **Live Switcher Remote (`/live/remote`):** Uses an 8-character one-time pairing code (10-minute expiry), brute-force lockout, explicit host approval/revocation inside Live Studio, and SHA-256 hashed 256-bit `x-drix-device-token` session tokens. Note: room storage is currently single-process in memory.
- **Trial & Entitlement Enforcement:** All server API routes (`render-jobs`, `shorts/render`, `shorts/clips`, `shorts/batch`, `podcast/handoff`, `team/invitations`, `transcribe`, `live/rtmp`, `auth/actions`) resolve effective plan tier through `src/lib/server/effective-entitlements.ts` (combining paid `subscriptions` + unexpired `trial_activations`).
- **Large media uploads:** TUS resumable uploads are already integrated for files at or above 18 MB, with a 2 GB per-file limit. Larger cinema originals need a separately designed multipart/object-storage workflow.



## Developer-only marketing preview

DRIX STUDIO is distributed as a desktop application. The Next.js renderer runs locally inside the Electron desktop app; it is not a customer-facing browser product.

The separate marketing preview server is for local developer review only:

```bash
npm run dev:marketing
```

Open http://localhost:4001 on the developer machine. Do not publish or deploy this preview as a browser-based studio.

The desktop application remains the customer product and is built with the desktop packaging scripts above.
