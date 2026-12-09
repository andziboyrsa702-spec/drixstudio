# DRIX STUDIO engineering remediation plan

This document tracks source-level findings from the repository review. A source inspection is not a substitute for running the application, tests, or a deployment smoke test.

## Changes made on this branch

- Social OAuth initiation now uses an unpredictable per-attempt state value instead of embedding the authenticated user's ID in a predictable value.
- OAuth state is stored in a platform-specific HttpOnly, SameSite=Lax cookie with a ten-minute lifetime.
- Provider authorization URLs are built with URLSearchParams.
- The local site URL fallback now matches the standard Next.js development port (3000).
- Provider callbacks fail closed unless the returned state matches the browser cookie. The callback explicitly reports that token exchange is not implemented, rather than implying that an account was connected.

## Remaining release blockers

### Social publishing

- Implement provider-specific authorization-code exchange for YouTube, TikTok, and Meta.
- Validate OAuth state and provider errors, then exchange codes server-side.
- Persist tokens encrypted at rest; never expose provider secrets or refresh tokens to client code.
- Implement token refresh, revocation, account disconnect, and connection-status handling.
- Confirm exact redirect URI and requested scopes against each provider's current developer configuration.
- Add callback integration tests for valid state, missing state, mismatched state, provider denial, expired state, and token-exchange failures.

### Rendering

- Verify a real authenticated project-to-worker-to-storage render end to end.
- Add fixtures covering multiple video layers, multiple audio layers, overlays, transitions, subtitles, and export profiles.
- Confirm cancellation, retry, stale-job recovery, progress reporting, and idempotent output handling.
- Do not describe the rendering pipeline as production-verified until those tests pass.

### Audio

- Replace filter-based formant approximation with a dedicated pitch/formant-preserving algorithm.
- Use a standards-compliant loudness measurement implementation and oversampled true-peak measurement.
- Replace the compressor-based peak-control approximation with a real look-ahead true-peak limiter.
- Add listening tests and deterministic DSP tests across sample rates, channel layouts, silence, clipping, and transient material.

### Product quality and operations

- Run the production build, TypeScript check, lint, and test suite in CI.
- Add end-to-end tests for sign-in, project permissions, uploads, editing, rendering, and account settings.
- Verify every route's authorization and every database table's row-level security policies.
- Add observability for failed uploads, render jobs, provider callbacks, and background worker health.
- Test keyboard navigation, reduced motion, responsive layouts, and error/empty/loading states.

## Verification status

No production build, live OAuth exchange, actual media render, or deployment smoke test is claimed by this source review. Those checks must be performed in an environment with the project's dependencies and configured provider credentials.

## Recent interaction-quality pass

- The Video Editor timeline ruler now exposes slider semantics and keyboard seeking (arrow keys, Shift+arrow for larger steps, Home, and End).
- The Audio Studio waveform lanes now expose the same keyboard seeking model.
- Both timeline surfaces support pointer capture for continuous mouse, pen, and touch scrubbing.
- Existing seek functions and playback state remain the source of truth; these changes improve input accessibility without introducing a second transport model.

## Latest verification

- The design-system and OAuth hardening rollout was merged to `main` after CI run #98 passed all configured validation steps.
- The interaction-quality changes are committed directly to `main`; a fresh CI run for the current main revision is pending.
- No browser-based interaction test or deployment smoke test has been performed for this pass.
