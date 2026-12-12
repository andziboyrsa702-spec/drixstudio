# DRIX STUDIO security review and desktop acceptance plan

Review baseline: `main` at `60fb09a0deedd483e07e0247f53b63b3cbb74806` (12 December 2026).

This is a source-level engineering review, not a penetration test or a production certification. It does not establish the state of deployed Supabase policies, hosting secrets, DNS, provider consoles, or a packaged application running on physical hardware.

## Changes in this review branch

- Privileged Electron IPC handlers now reject calls unless they originate from the trusted application's main frame and exact configured app origin.
- The Electron packaging allow-list now includes `security-policy.js` and `rtmp-retry.js`, both required at runtime by `main.js`.
- Unit coverage exercises trusted-main-frame policy. A packaging regression test verifies required runtime modules are included.

## Findings and required follow-up

### Critical / high priority

1. **Electron IPC sender trust — addressed in this branch.** Before this change, IPC handlers accepted messages without checking the sending frame. A compromised renderer or unexpected frame could attempt privileged NDI, FFmpeg, RTSP, and RTMP operations. All registered IPC channels now pass through trusted wrappers. Keep this check in the main process; preload gating alone is not an authorization boundary.
2. **Screen capture source selection — unresolved, high privacy impact.** The current display-media handler chooses the first enumerated screen/window source automatically. This is not an explicit user choice and can capture the wrong display or a private window. Replace with a system picker where supported, and a clear user-driven source picker elsewhere. Do not ship silent first-source selection as a user-consent experience.
3. **Packaged desktop runtime dependencies — addressed in this branch.** The electron-builder `files` allow-list previously omitted two modules imported by `main.js`. Build artifacts must be smoke-tested on Windows, macOS and Linux after this correction.
4. **OAuth publishing callback — incomplete by design.** The publishing OAuth route currently validates callback state and returns HTTP 501 rather than exchanging provider authorization codes. The setup documentation must not be interpreted as proof that YouTube/TikTok/Meta account connection is complete. Do not store tokens until provider exchange, issuer/audience validation, redirect URI validation, state/PKCE, token encryption and account ownership checks are implemented and tested.

### Medium priority

5. **Admin-client authorization — verify continuously.** Routes using the Supabase service-role client bypass RLS. The inspected connections and YouTube publishing paths explicitly filter by the authenticated user's ID; preserve this requirement for every admin query and mutation. Add negative tests proving user A cannot read or mutate user B's connections or publish another user's render.
6. **Render/transcription authorization and abuse controls — needs deeper testing.** Current routes authenticate users and rely on RLS for project/asset access. Add role-matrix tests (owner/editor/viewer/non-member), request-size limits, per-user rate limits and provider-cost quotas. In particular, test viewer access to expensive transcription operations and ensure the intended product role is enforced.
7. **Webhook and billing lifecycle — not verified.** Checkout creation authenticates the caller, but subscription state must only be changed by a verified Stripe webhook or trusted server process. Verify webhook signature, replay/idempotency handling, event ordering and that browser input cannot grant entitlements.
8. **Electron media and RTMP payload validation — partial.** NDI frame/audio dimensions and byte lengths have bounds. Extend equivalent hard limits to RTMP WebM chunks and validate RTSP/RTMP URL lengths and protocols consistently. Never interpolate user input into shell command strings; retain argument-array spawning.
9. **OAuth navigation and provider acceptance — needs physical testing.** Electron allows the configured Supabase host and Google/Microsoft identity hosts. Test the real provider redirects and callback flow in packaged builds. Confirm external links never regain the privileged preload bridge.
10. **Camera proxy limits — partial.** SSRF protection validates public IPv4 targets and pins DNS. The in-memory per-user stream cap is per process only; use a distributed limit if horizontally scaled. Test IPv6, DNS rebinding, redirects, cancellation, slow clients and upstream response-size behavior.

### Database / RLS review

- Core project, membership, media, edit-session and render-job policies use project membership/role helpers in the private schema.
- Live broadcast events have user-scoped select/insert/update/delete policies.
- Brand profiles, subscriptions and usage records are user-scoped; project content tables are project-role scoped.
- Service-role queries bypass these policies and therefore require explicit ownership predicates in application code.
- This review inspected migration source only. It did not connect to the production Supabase project or confirm which migrations are deployed.
- A catalog-level SQL verification script now checks core-table RLS and social_connections client-policy absence: supabase/tests/security_rls_verification.sql. It must still be run against the intended disposable/staging Supabase project; no live project was accessed.
- Verify storage policies against real project UUID folder paths and confirm that upload/update/delete paths cannot cross project boundaries.

## Electron acceptance matrix

Run these on each supported OS using the actual packaged artifact, not only `electron .`. Automated source-level acceptance tests now cover OAuth origin policy, media permission scoping, preload isolation, explicit screen source selection and cancellation. See desktop/ACCEPTANCE.md.

| Area | Test | Expected result |
|---|---|---|
| Startup | Fresh install, first launch, restart | App opens; no missing-module error; local server readiness is handled |
| Permissions | Camera and microphone from trusted app origin | Permission prompt/behavior is intentional and devices become selectable |
| Permissions | Request media from an untrusted origin or child frame | Denied |
| Screen capture | Open display picker and choose screen/window | Only the user-selected source is captured; cancel produces no capture |
| Navigation | Navigate to an untrusted site, data URL, file URL or javascript URL | Privileged renderer blocks it |
| OAuth | Supabase → Google/Microsoft → app callback | Provider flow returns to app; no privileged bridge is exposed to provider pages |
| IPC | Invoke each channel from the trusted main frame | Expected operation only, with argument validation |
| IPC | Invoke from iframe/untrusted frame | Rejected; no child process starts |
| RTMP | Start/stop one destination; repeat with 2 and 3 destinations | Status is accurate; stopping is clean; destination failures are isolated |
| RTSP | Start/stop a valid camera stream and malformed URLs | Valid stream works; malformed input is rejected; child process is cleaned up |
| NDI | Start/stop sender and send bounded video/audio frames | Sender status is accurate; invalid dimensions/payloads are dropped |
| Lifecycle | Close window during active capture/stream | Child processes and timers are cleaned up |
| Packaging | Windows portable + installer, macOS DMG, Linux AppImage | All required runtime files exist and app launches |

Record OS version, artifact hash, Electron version, device model, test result and logs for every run. Screen-capture and OAuth tests require a human-operated desktop session and provider configuration; CI cannot prove those flows.

## Release gate

Do not mark the desktop build accepted until:
- CI passes, including the packaging regression test.
- Packaged smoke tests pass on every supported OS.
- Screen capture uses explicit user source selection.
- IPC rejection tests pass for child/untrusted frames.
- Supabase RLS and cross-account tests pass against a disposable test project.
- Provider OAuth and verified billing webhook flows pass with test credentials.
- No secrets, authorization codes, refresh tokens or stream keys appear in logs.



## New verification artifacts

- `supabase/tests/security_rls_verification.sql` — catalog-level RLS deployment checks; requires execution against a disposable/staging Supabase database.
- `docs/stripe-webhook-security-audit.md` — documents the absent Stripe webhook and blocks paid entitlement activation until verified processing exists.
- `desktop/ACCEPTANCE.md` — packaged OAuth, camera, microphone and screen-capture acceptance matrix.
- `src/lib/__tests__/project-access.test.ts` — owner/editor/viewer/non-member role tests.
