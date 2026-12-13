import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripePriceTier, stripeSubscriptionStatus, verifyStripeSignature } from "@/lib/stripe-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StripeObject = Record<string, unknown>;
type StripeEvent = { id: string; type: string; created: number; data: { object: StripeObject } };

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

async function readBoundedBody(request: Request, maxBytes = 1_000_000): Promise<string> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) throw new Error("Payload too large");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("Payload too large");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks.map(chunk => Buffer.from(chunk))));
}

async function fetchStripeSubscription(subscriptionId: string): Promise<StripeObject> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe server credentials are not configured.");
  const response = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({})) as StripeObject;
  if (!response.ok) throw new Error("Could not verify the subscription with Stripe.");
  return payload;
}

function getPriceId(subscription: StripeObject): string | null {
  const items = subscription.items as { data?: Array<{ price?: { id?: string } }> } | undefined;
  return asString(items?.data?.[0]?.price?.id);
}

async function resolveUserId(admin: ReturnType<typeof createAdminClient>, subscriptionId: string, metadataUserId: string | null): Promise<string | null> {
  if (metadataUserId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(metadataUserId)) {
    return metadataUserId;
  }
  const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_subscription_id", subscriptionId).maybeSingle();
  return asString(data?.user_id);
}

async function applySubscription(admin: ReturnType<typeof createAdminClient>, subscription: StripeObject, eventCreated: number, fallbackUserId?: string | null, forcedStatus?: "active" | "past_due" | "cancelled" | "trialing") {
  const subscriptionId = asString(subscription.id);
  const customerId = asString(subscription.customer);
  if (!subscriptionId || !customerId) throw new Error("Stripe subscription is missing its canonical identifiers.");

  const metadata = subscription.metadata as Record<string, unknown> | undefined;
  const userId = await resolveUserId(admin, subscriptionId, asString(metadata?.user_id) ?? fallbackUserId ?? null);
  if (!userId) throw new Error("Verified subscription could not be mapped to a DRIX account.");

  const priceTier = stripePriceTier(getPriceId(subscription));
  const metadataTier = asString(metadata?.plan_tier);
  const planTier = priceTier;
  if (!planTier || metadataTier !== planTier) throw new Error("Stripe subscription price and account plan metadata do not match configured DRIX plans.");

  const periodEnd = asNumber(subscription.current_period_end);
  const periodEndIso = periodEnd ? new Date(periodEnd * 1000).toISOString() : null;
  const result = await admin.rpc("apply_stripe_subscription_event", {
    p_user_id: userId,
    p_plan_tier: planTier,
    p_status: forcedStatus ?? stripeSubscriptionStatus(asString(subscription.status) ?? "canceled"),
    p_customer_id: customerId,
    p_subscription_id: subscriptionId,
    p_period_end: periodEndIso,
    p_event_created: eventCreated
  });
  if (result.error) throw new Error("Could not persist verified subscription state.");
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }

  let rawBody: string;
  try {
    rawBody = await readBoundedBody(request);
  } catch {
    return NextResponse.json({ error: "Stripe webhook payload is missing or exceeds the 1 MB limit." }, { status: 413 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!verifyStripeSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid Stripe webhook signature." }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
    if (!event.id || !event.type || !Number.isSafeInteger(event.created) || !event.data?.object) throw new Error("Invalid event shape");
  } catch {
    return NextResponse.json({ error: "Invalid Stripe event payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const claim = await admin.rpc("claim_stripe_webhook_event", {
    p_event_id: event.id,
    p_event_type: event.type,
    p_event_created: event.created
  });
  if (claim.error) return NextResponse.json({ error: "Could not claim webhook event for processing." }, { status: 500 });
  if (claim.data !== true) return NextResponse.json({ received: true, duplicate: true });

  try {
    const object = event.data.object;
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const paymentReady = object.payment_status === "paid" || object.payment_status === "no_payment_required" || event.type === "checkout.session.async_payment_succeeded";
      if (object.mode === "subscription" && paymentReady) {
        const subscriptionId = asString(object.subscription);
        const sessionCustomer = asString(object.customer);
        const metadata = object.metadata as Record<string, unknown> | undefined;
        const sessionUserId = asString(metadata?.user_id);
        const sessionTier = asString(metadata?.plan_tier);
        if (!subscriptionId || !sessionCustomer || !sessionUserId || !sessionTier) {
          throw new Error("Checkout session is missing its server-created account metadata.");
        }
        const subscription = await fetchStripeSubscription(subscriptionId);
        if (asString(subscription.customer) !== sessionCustomer) throw new Error("Stripe customer mismatch.");
        const subscriptionMetadata = subscription.metadata as Record<string, unknown> | undefined;
        if (asString(subscriptionMetadata?.user_id) !== sessionUserId || asString(subscriptionMetadata?.plan_tier) !== sessionTier) {
          throw new Error("Stripe subscription metadata does not match its checkout session.");
        }
        await applySubscription(admin, subscription, event.created, sessionUserId);
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscriptionId = asString(object.id);
      if (!subscriptionId) throw new Error("Stripe subscription event is missing its identifier.");
      const canonicalSubscription = await fetchStripeSubscription(subscriptionId);
      await applySubscription(admin, canonicalSubscription, event.created);
    } else if (event.type === "invoice.payment_failed" || event.type === "invoice.payment_succeeded") {
      const parent = object.parent as { subscription_details?: { subscription?: unknown } } | undefined;
      const subscriptionId = asString(object.subscription) ?? asString(parent?.subscription_details?.subscription);
      if (subscriptionId) {
        const subscription = await fetchStripeSubscription(subscriptionId);
        const forcePastDue = event.type === "invoice.payment_failed" && asString(subscription.status) !== "canceled";
        await applySubscription(
          admin,
          subscription,
          event.created,
          null,
          forcePastDue ? "past_due" : undefined
        );
      }
    }

    const finished = await admin.from("stripe_webhook_events").update({
      status: "processed", processed_at: new Date().toISOString(), locked_until: new Date().toISOString(), last_error: null
    }).eq("event_id", event.id);
    if (finished.error) throw new Error("Could not mark Stripe event as processed.");
    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 400) : "Webhook processing failed.";
    await admin.from("stripe_webhook_events").update({
      status: "failed", last_error: message, locked_until: new Date().toISOString()
    }).eq("event_id", event.id);
    return NextResponse.json({ error: "Stripe event processing failed; Stripe may retry delivery." }, { status: 500 });
  }
}
