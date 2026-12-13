# Stripe billing webhook security audit

## Main-branch baseline

The main branch checkout route previously created hosted Checkout Sessions but had no webhook processor. The success redirect was never proof of payment and must not activate entitlements.

## Production-readiness branch implementation

The `production/overall-gap-closure` branch adds:

- A Node.js `POST /api/billing/webhook` endpoint that verifies the Stripe signature against the unmodified request body.
- HMAC-SHA256 signature comparison with constant-time comparison, a 300-second timestamp tolerance and a 1 MB request-body limit.
- A durable event ledger with atomic event claims, processing leases, retryable failed events and duplicate-delivery handling.
- Server-configured Stripe Price IDs. Checkout refuses to start if the selected plan price is not configured.
- User and plan metadata attached to both Checkout Session and Subscription objects.
- Canonical subscription retrieval from Stripe before applying subscription lifecycle changes.
- Database constraints preventing one Stripe customer/subscription from being attached to multiple DRIX accounts.
- Monotonic event-created timestamps to reject stale subscription updates.
- Fail-closed entitlement downgrade to Starter on cancellation or payment failure.
- Unit tests for valid signatures, body tampering, wrong secrets, stale timestamps, malformed headers, price mapping and status mapping.

## Required deployment configuration

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_ID_CREATOR`
- `STRIPE_PRICE_ID_PROFESSIONAL`
- `STRIPE_PRICE_ID_STUDIO`
- Supabase server secret key (`SUPABASE_SECRET_KEY` preferred)
- Apply `20261213000100_stripe_webhook_processing.sql`

Configure the Stripe webhook destination as `https://YOUR_APP_ORIGIN/api/billing/webhook` and subscribe it to:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`
- `invoice.payment_succeeded`

## Release gates

This source change does not prove a live Stripe account is configured. Before enabling paid entitlements, send signed Stripe test-mode events through the deployed endpoint and verify the resulting `subscriptions` row, duplicate delivery behavior, stale event handling, failed payment downgrade and cancellation downgrade. Confirm the deployed Stripe Price IDs map to the intended DRIX plans.

Do not grant paid access from browser parameters, checkout redirects, client-side state or unsigned webhook payloads.
