# DRIX STUDIO — Security Programme, Threat Model & Operational Runbooks

> **Honesty Disclosure:** DRIX STUDIO has **not** undergone an independent third-party penetration test or formal security certification (SOC 2 / ISO 27001). Controls below follow OWASP ASVS Level 2 as the engineering baseline.

## 1. Threat Model Summary (21 Covered Vectors)

| Threat | Implemented Mitigation | Remaining / External Control |
| --- | --- | --- |
| Account takeover | Supabase Auth, TOTP MFA (`aal2`), global sign-out | Enable breached-password checks & CAPTCHA/rate limits in Supabase Auth |
| Privilege escalation | Separate `public.platform_admins` table; workspace owners NEVER become platform admins | Review `platform_admins` grants quarterly |
| Broken access control | Deny-by-default `requirePlatformAdmin()`, server RBAC, Supabase RLS | Apply all pending SQL migrations to hosted Supabase |
| Cross-user / workspace access | Project-scoped RLS via `private.is_project_member()` | Run staging two-user RLS integration tests |
| Session hijacking | Secure HttpOnly cookies via `@supabase/ssr`, MFA challenge on `aal2` | Configure strict cookie domain & idle timeout policy |
| Credential stuffing / brute force | Login throttling in auth provider; rate limiting on `/api/share/[token]` | Add distributed Redis/Upstash or CDN edge rate limiting |
| API abuse | Zod/runtime validation, body size limits, `Cache-Control: no-store` | Add WAF/edge rate limits across all instances |
| SQL injection | Parameterized Supabase PostgREST queries; no raw string SQL concatenation | Maintain CI code review |
| XSS | React escaping, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` | Add strict Content-Security-Policy once inline scripts audited |
| CSRF | SameSite cookies + JSON POST mutations | Add strict `Origin` verification on state-changing APIs |
| SSRF | Allowlisted OAuth/auth origins in `desktop/security-policy.js` | Validate any user-supplied URL before server `fetch` |
| Insecure uploads | Bucket MIME/size caps + UUID-folder RLS policies | Add malware scanning pipeline for enterprise clients |
| Storage exposure | Private buckets, short-lived batched `createSignedUrls` | Never share signed URLs publicly |
| Token leakage | SHA-256 `token_hash` for invites, delivery & share links; `scrypt` link passwords; fail-closed AES-256-GCM token encryption (`src/lib/social-connections-store.ts` refuses `NEXT_PUBLIC_*` & hardcoded fallbacks) | Set dedicated 32-byte `PUBLISHING_TOKEN_ENCRYPTION_KEY` in prod |
| Webhook forgery / replay | HMAC timing-safe verify + `stripe_webhook_events` idempotency | Rotate `STRIPE_WEBHOOK_SECRET` on suspected leak |
| Payment / trial manipulation | Server-authoritative `trial_activations` + `subscriptions` + monotonic RPC | Test live Stripe test-mode webhooks end-to-end |
| Malicious Electron renderer | `contextIsolation: true`, `nodeIntegration: false`, IPC sender origin guard | Review `sandbox: true` compatibility with native modules |
| Supply-chain compromise | Lockfiles, minimal deps, Electron security tests | Run `npm audit` and Dependabot on CI |
| DoS / resource exhaustion | Bounded FFmpeg timeouts, worker max source/output bytes | Scale worker replicas & CDN edge caching |

## 2. Operational Procedures

### Administrator Onboarding & Offboarding
- **Onboard:** Verify user completed TOTP MFA enrollment -> insert explicit role row in `public.platform_admins` via service-role SQL -> log in `admin_audit_events`.
- **Offboard / Emergency Revoke:** Set `revoked_at = now()` in `public.platform_admins` immediately -> `requirePlatformAdmin()` denies access on the very next request -> revoke user sessions.

### Secret Rotation
1. Generate new CSPRNG secret (`openssl rand -hex 32` for `PUBLISHING_TOKEN_ENCRYPTION_KEY` or `PUBLISHING_CRON_SECRET`).
2. Update deployment environment variables in Railway / Vercel / Supabase.
3. Re-encrypt or force OAuth reconnect if rotating token encryption key.
4. Rotate `STRIPE_WEBHOOK_SECRET` in Stripe Dashboard and server simultaneously.

### Security Incident Response
1. **Contain:** Revoke compromised share links (`revoked_at`), suspend compromised accounts (`platform_account_controls`), revoke compromised admins.
2. **Investigate:** Query immutable `admin_audit_events`, `security_events`, and `project_share_events`.
3. **Notify:** Record incident in `public.system_incidents` so `/docs` System Status updates transparently.
4. **Recover & Postmortem:** Verify backups, roll forward additive fixes, update runbooks.

### Migration Rollback Policy
All migrations (`20261223000100`–`20261223000600`) are strictly additive. To roll back safely without losing user data, disable the calling API feature flag first before dropping any newly added table in a dedicated reverse migration.

### Remaining Security Gaps (Honest Disclosure)
- `src/lib/social-connections-store.ts` now **fails closed** when no server secret exists and never falls back to `NEXT_PUBLIC_*` or hardcoded literals; **always configure a dedicated 32-byte `PUBLISHING_TOKEN_ENCRYPTION_KEY` in production** so vault encryption is independent of the Supabase service credential.
- Live Switcher Remote (`/live/remote` + `/api/live/remote`) now enforces an **8-character CSPRNG one-time pairing code** (10-minute expiry), **per-client brute-force rate limiting and lockout**, **explicit host approval** (`Approve` / `Deny` / `Revoke` in Live Studio), and **SHA-256 hashed 256-bit device session tokens** sent via `x-drix-device-token` header. Because room state and rate limits are still per-process in memory, multi-instance cloud deployments should move pairing state and rate limiting to Redis/PostgreSQL.
- Rate limiting in `src/lib/project-sharing-engine.ts` is per-process in-memory; deploy edge/CDN or Redis-backed distributed rate limiting for horizontally scaled instances.
- `sandbox: true` should be evaluated in `desktop/main.js` against existing native preload bridges.
