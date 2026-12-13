# DRIX STUDIO social publishing setup

## What is implemented

- The YouTube upload endpoint exists, but the current OAuth callback deliberately returns HTTP 501; no provider account is connected by that callback yet.
- TikTok, Instagram and Facebook callbacks also return HTTP 501. Their upload/publish APIs are not wired into the release composer.
- The YouTube upload route can publish a completed MP4 only after a valid encrypted connection record is created by a future, verified OAuth callback.
- The token table and encryption helper are present, but this branch does not claim provider account linking is complete.

Do not interpret an OAuth start redirect, environment readiness badge, or YouTube upload endpoint as proof that an account is connected or that publishing is ready.

## Required server environment

Set these on the Next.js deployment, not in browser-exposed variables:

- `NEXT_PUBLIC_SITE_URL`: canonical app origin, without a trailing slash.
- `SUPABASE_SECRET_KEY` (preferred) or legacy `SUPABASE_SERVICE_ROLE_KEY`.
- `PUBLISHING_TOKEN_ENCRYPTION_KEY`: exactly 32 random bytes encoded as 64 hex characters or base64.
- `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET`.
- `TIKTOK_CLIENT_KEY` and `TIKTOK_CLIENT_SECRET` for TikTok account linking.
- `META_APP_ID` and `META_APP_SECRET` for Facebook/Instagram account linking.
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
