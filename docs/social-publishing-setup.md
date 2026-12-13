# DRIX STUDIO social publishing setup

## What is implemented on production/overall-gap-closure

- YouTube OAuth authorization-code exchange with PKCE (S256).
- Short-lived HttpOnly state cookie bound to the signed-in DRIX user; callback validates both state and current account.
- YouTube channel identity lookup before a connection is saved.
- AES-256-GCM encrypted access/refresh-token persistence in `public.social_connections`; browser clients never receive token material.
- YouTube token refresh and resumable MP4 publishing from a completed cloud render.
- Publishing Centre displays the connected YouTube channel identity from the server-side connection endpoint.
- The social connection table is created by the additive migration `20261213000200_social_connections.sql`.

TikTok, Instagram and Facebook direct OAuth/publishing remain intentionally unavailable. Their cards use manual upload links; no provider is shown as OAuth-ready until its complete callback and publishing flow exist.

This branch's YouTube flow is source-implemented but still requires deployment configuration and a real provider acceptance test.

## Required server environment

Set these on the Next.js deployment, not in browser-exposed variables:

- `NEXT_PUBLIC_SITE_URL`: canonical app origin, without a trailing slash.
- `SUPABASE_SECRET_KEY` (preferred) or legacy `SUPABASE_SERVICE_ROLE_KEY`.
- `PUBLISHING_TOKEN_ENCRYPTION_KEY`: exactly 32 random bytes encoded as 64 hex characters or base64.
- `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET` for the implemented YouTube OAuth flow.
- `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`) for server-only connection persistence.
- `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `META_APP_ID` and `META_APP_SECRET` are future-provider configuration only; direct linking is not enabled in this branch.
- Optional `META_GRAPH_VERSION` (defaults to `v21.0`).

Generate a fresh encryption key in a trusted terminal with:

```sh
openssl rand -hex 32
```

Store the resulting value in the deployment secret manager. Never commit the real key, OAuth client secrets, or provider tokens. Back up the encryption key securely: existing encrypted account tokens cannot be decrypted if the key is lost.

## Provider application setup

Register these exact callback URLs with each provider, replacing the origin with the production app URL:

- `https://YOUR_APP_ORIGIN/api/publishing/oauth?callback=youtube`
- `https://YOUR_APP_ORIGIN/api/publishing/oauth?callback=tiktok`
- `https://YOUR_APP_ORIGIN/api/publishing/oauth?callback=instagram`
- `https://YOUR_APP_ORIGIN/api/publishing/oauth?callback=facebook`

Provider review, test-user eligibility, scopes, privacy policy and platform approval remain governed by each provider. YouTube requests upload and channel-read scopes. TikTok requests creator identity and video-upload/publish scopes. Meta requests Page and Instagram professional-account permissions.

## Database

The `social_connections` migration creates an RLS-enabled table with no authenticated policies. Only the server-side secret-key client is granted table access. The table stores encrypted token payloads, not plaintext access or refresh tokens.

The editor realtime migrations publish `edit_sessions` and restrict private presence channels to project members.

## YouTube publishing flow

1. Complete the YouTube OAuth connection.
2. Select a succeeded cloud MP4 export in Publishing Centre.
3. Enter title, description and visibility.
4. Publish. The server checks the signed-in user can read the render job and storage object, refreshes credentials if needed, then streams the MP4 through YouTube's resumable upload API.
5. The response returns the resulting YouTube URL.

The upload route currently enforces a 2 GB maximum and accepts completed MP4 render jobs only. Provider quotas, channel restrictions and YouTube review status can still reject an upload.
