# Stripe webhook security audit

Review target: security/electron-ipc-and-packaging at the current review commit.

## Implementation status on main

The main branch does not yet contain a verified billing webhook. The `production/overall-gap-closure` branch adds a Node.js webhook endpoint, raw-body HMAC signature validation, timestamp tolerance, durable event claims, canonical Stripe subscription retrieval, configured Price ID checks and monotonic subscription updates. Those changes are not active until the migration and branch are merged and deployed.

The repository contains src/app/api/billing/checkout/route.ts but no Stripe webhook route or event processor was found in the application route tree. The checkout endpoint authenticates the caller and places the authenticated user's ID and requested tier in Checkout Session metadata. It creates a hosted Checkout Session only.

The following controls are therefore NOT implemented or not verifiable:

- Stripe-Signature verification against the unmodified raw request body and configured webhook signing secret.
- Timestamp tolerance and replay rejection.
- Durable event-ID idempotency and duplicate delivery handling.
- Event ordering protection for subscription updates and cancellations.
- Server-side mapping from Stripe customer/subscription IDs to the authenticated account.
- Server-side entitlement updates after verified payment events.
- Protection against a browser success redirect or client-supplied tier granting access.
- Handling for checkout completion, asynchronous payment success/failure, subscription update/deletion, invoice payment failure, and refunds/disputes where applicable.

## Existing checkout observations

- Caller authentication is required before session creation.
- Tier values are allow-listed against the server-side entitlement map.
- User ID and tier are attached as Stripe metadata.
- The success URL is only a browser redirect; it is not proof of payment and must never be used to activate a plan.
- The production-readiness branch switches checkout to server-configured Price IDs (`STRIPE_PRICE_ID_CREATOR`, `STRIPE_PRICE_ID_PROFESSIONAL`, `STRIPE_PRICE_ID_STUDIO`) and refuses checkout when the selected price is not configured.

## Required implementation before paid entitlements

1. Add a Node.js webhook route that reads the raw body and verifies the signature using Stripe's official SDK or an equivalently reviewed verifier.
2. Persist processed Stripe event IDs under a unique constraint before applying side effects; make retries safe.
3. Retrieve canonical Stripe objects server-side and validate metadata, customer ownership, subscription status, currency, price/plan mapping and account binding.
4. Apply entitlements only from verified server-side events; make updates idempotent and resilient to out-of-order events.
5. Never accept plan tier, payment status, customer ID or subscription ID from the browser as authority.
6. Add integration tests using Stripe test-mode signed fixtures for valid signatures, invalid signatures, stale timestamps, duplicate events, wrong-account metadata and out-of-order updates.
7. Configure the endpoint secret in the deployment environment and verify a real test-mode webhook delivery before enabling paid features.

## Release decision

Do not treat checkout success as an active subscription. Paid plan activation remains disabled until the webhook code and migration are deployed, Stripe test-mode events pass, the three Price IDs and webhook signing secret are configured, and subscription state is verified end-to-end. The success redirect is never treated as payment proof.
