# DRIX STUDIO — whole-product gap audit

> **Update (Branch `feat/platform-readiness-audit`, Dec 2026):** All 27 Supabase database checks (3 private storage buckets + 24 tables through `20261223000600`) have been verified live in hosted Supabase. Remote live pairing (`/live/remote` + `/api/live/remote`) is now hardened with 8-char CSPRNG one-time codes (10-min expiry), rate limiting, explicit host approval/revocation, and SHA-256 hashed device tokens. `src/lib/social-connections-store.ts` no longer falls back to `NEXT_PUBLIC_*` or hardcoded strings. All backend enforcement API routes now resolve both active paid subscriptions AND unexpired `trial_activations` via `src/lib/server/effective-entitlements.ts`, and `POST /api/live/rtmp` now enforces `maxRtmpDestinations`. Typography tokens in `src/app/globals.css` restore the 3-font system (`Inter`, `Space Grotesk`, `IBM Plex Mono`). Remaining public-launch blockers: configure dedicated `PUBLISHING_TOKEN_ENCRYPTION_KEY`, `STRIPE_*`, social OAuth credentials, deploy `worker/`, code-sign Windows/macOS desktop builds (`DrixelLabs INC.`), complete physical device acceptance (X AIR / cameras / RTMP / ASIO), and move in-memory pairing/podcast-export maps to durable backing before multi-instance cloud scaling.

Audit baseline: `main` at `d6751e82cfa5524007c9f81be900d46eccc76c4a`, reviewed 13 December 2026. This is a source and open-pull-request audit, not a production penetration test, provider approval, or physical-device acceptance test.

## Product areas already present

- **Workspace foundation:** Next.js App Router, Supabase authentication/Postgres/private storage, project creation, role-aware project access, dashboard, settings, team workspace and usage/entitlement definitions.
- **Media library:** asset listing, previews, filtering, rename/delete, direct uploads and TUS resumable uploads from 18 MB up to the current 2 GB per-file cap.
- **Video production:** multi-track timeline, program preview, transform/color controls, captions, markers, undo/redo, project persistence and FFmpeg render queue/worker.
- **Audio production:** Web Audio playback/mastering foundation, waveform, meters and WAV export. Advanced DSP and native engine work is in a separate open PR stack and is not all in main.
- **Podcast and Shorts:** multicamera podcast switching/cut-list handoff; transcription/highlight review, caption editing, reframing and approved clip rendering.
- **Brand and templates:** brand profiles, transparent-logo support, palettes and reusable production templates.
- **Live production:** scenes, source handling, RTMP output and NDI/RTSP native helper integrations exist in the live-production codebase. Machine-level SDKs, provider credentials and physical acceptance remain external requirements.
- **Publishing foundation:** release metadata, YouTube upload endpoint and encrypted-token storage infrastructure exist. The current OAuth callback is fail-closed and returns HTTP 501, so the provider connection workflow is not production-ready.

## Confirmed gaps and release blockers

### P0 — account, payment and security correctness

1. **Stripe billing lifecycle:** main has checkout creation and subscription schema, but no signed webhook processor. The `production/overall-gap-closure` branch adds signature verification, timestamp tolerance, durable event claims, configured Price ID mapping, canonical subscription retrieval and monotonic subscription updates. It still requires migration deployment, Stripe test-mode delivery and secret configuration.
2. **Social OAuth:** YouTube is implemented on this branch with PKCE, session-bound state, channel identity verification and encrypted refresh-token storage. TikTok, Instagram and Facebook OAuth/publishing remain unavailable. YouTube still needs deployed secrets, migration and provider acceptance tests.
3. **Security integration:** Electron IPC hardening and desktop acceptance changes remain in open PRs, and the PR stack must be rebased/integrated without losing newer main changes. Admin/service-role ownership checks, role matrices, upload limits, rate limits and negative cross-account tests need continuous coverage.
4. **Production configuration:** provider credentials, signing keys, Supabase migration state, allowed origins, storage policies and deployed environment settings must be verified in staging; source code alone cannot prove these are correct.

### P1 — professional workflow completeness

1. **Audio engine:** a native WASAPI foundation exists in an open PR stack, but the DAW PCM stream is not yet unified with the C++ hardware graph. Complete sample-buffer transport, native mixer graph, per-musician cue buses, hardware inserts with round-trip delay compensation, VST3 scanning/loading/state recall and ASIO acceptance.
2. **Live broadcast:** improve backup-source recovery, device-loss handling, per-output monitor routing, clock/latency diagnostics and broadcast incident recovery. Gapless failover and network audio monitoring must be tested, not inferred from control messages.
3. **Video editor:** validate preview/export parity for all transforms, keyframes, transitions, clip-local audio timing, layered compositing, captions and project save/restore. Rotation keyframe parity, transition overlap handles and some zoom-out transform parity are documented follow-ups.
4. **Publishing:** implement provider-specific YouTube, TikTok, Instagram and Facebook OAuth code exchange, PKCE/state validation where supported, encrypted token persistence, account identity verification, upload APIs, provider status polling and retry-safe publishing jobs. Do not show a connected/ready badge until the actual provider flow succeeds.
5. **Billing entitlements:** verified subscription state now drives the Billing page, customer portal and project-count/export-resolution checks in project creation. Full enforcement of storage, render minutes, transcription minutes, team seats and paid feature gates remains incomplete. The checkout redirect must never grant access; paid features remain gated until webhook test events and database state are verified.

### P2 — scale, resilience and operations

- Extend resumable media uploads beyond the current 2 GB cap with an explicit multipart/object-storage design and recovery tests.
- Add distributed rate limiting and quotas for transcription, render creation, media proxying and publishing.
- Add worker health/queue observability, stuck-job recovery, dead-letter handling, safe retry controls and per-project usage reconciliation.
- Add database backup/restore exercises, migration drift checks, storage lifecycle/retention controls and disaster-recovery runbooks.
- Complete Windows/macOS/Linux packaged-installer smoke tests, updater tests, OAuth redirect tests, signing/notarization and native dependency packaging.
- Add accessibility checks, keyboard-only workflow tests, responsive layout checks, browser compatibility and automated end-to-end user journeys.

### P3 — premium product differentiation

- Real-time AudioWorklet versions of offline-only dynamic EQ and transient processing.
- Multi-lane modulation, freeform modular routing, calibrated spectral analysis and saved mixer scenes.
- Native VST3 hosting with sandboxing, crash isolation and state migration.
- Networked low-latency monitor audio with per-musician cue mixes.
- Video finishing additions such as advanced transitions, motion/rotation keyframes, effect graph editing, proxy workflows and render-region previews.
- Cross-session project intelligence with user-controlled retention and transparent recommendations.

## Existing work that must not be duplicated

- TUS resumable uploads are already implemented; improve reliability or limits rather than rebuilding the uploader.
- The current render queue uses database-backed atomic claiming and retry recovery.
- Project access roles and core RLS helpers already exist; extend tests and policies instead of replacing the access model.
- YouTube resumable upload code exists; the missing dependency is a secure working OAuth connection and end-to-end provider validation.
- Audio, native desktop and live-production work exists in separate open PR branches. Integrate and test those stacks rather than creating competing parallel implementations.

## Integration and acceptance policy

1. Do not merge the open PR stack wholesale. Resolve the non-mergeable branches, compare each against the latest main, and integrate one dependency-ordered slice at a time.
2. Run typecheck, lint, unit tests, Next.js production build, worker tests/build, desktop packaging checks and native Windows build for each integrated slice.
3. Keep hardware, ASIO, NDI, RTMP provider and real OAuth tests explicitly marked as external acceptance until they are run on the required machine/accounts.
4. Keep incomplete provider and hardware features disabled or clearly labelled. Never substitute simulated success for an external operation.
5. Preserve existing project data, storage paths, access policies and user workflows. Use additive migrations and regression tests for every schema or processing change.
