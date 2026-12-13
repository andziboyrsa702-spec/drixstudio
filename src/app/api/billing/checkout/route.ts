import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ENTITLEMENTS, type PlanTier } from "@/lib/entitlements";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4000").replace(/\/$/, "");

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to manage billing." }, { status: 401 });
  }

  const { data: currentSubscription, error: subscriptionLookupError } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id, status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (subscriptionLookupError) {
    return NextResponse.json({ error: "Could not verify the current subscription state." }, { status: 500 });
  }
  if (currentSubscription && (currentSubscription.status === "active" || currentSubscription.status === "trialing")) {
    return NextResponse.json({ error: "An active subscription already exists. Use subscription management instead of creating another checkout." }, { status: 409 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return NextResponse.json(
      { error: "Stripe billing is not configured yet. Set STRIPE_SECRET_KEY in server environment variables." },
      { status: 503 }
    );
  }

  let body: { tier?: PlanTier };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const tier = body.tier;
  if (typeof tier !== "string" || !Object.hasOwn(ENTITLEMENTS, tier) || tier === "starter") {
    return NextResponse.json({ error: "Choose a paid subscription tier (creator, professional, studio)." }, { status: 400 });
  }

  const plan = ENTITLEMENTS[tier];
  const priceId = process.env[`STRIPE_PRICE_ID_${tier.toUpperCase()}`];
  if (!priceId) {
    return NextResponse.json(
      { error: `Stripe price is not configured for the ${plan.name} plan. Configure STRIPE_PRICE_ID_${tier.toUpperCase()} before enabling checkout.` },
      { status: 503 }
    );
  }
  const params = new URLSearchParams({
    mode: "subscription",
    success_url: `${SITE_URL}/billing?checkout=success`,
    cancel_url: `${SITE_URL}/billing?checkout=cancelled`,
    ...(currentSubscription?.stripe_customer_id
      ? { customer: currentSubscription.stripe_customer_id }
      : { customer_email: user.email || "" }),
    client_reference_id: user.id,
    "line_items[0][quantity]": "1",
    "line_items[0][price]": priceId,
    "metadata[user_id]": user.id,
    "metadata[plan_tier]": tier,
    "subscription_data[metadata][user_id]": user.id,
    "subscription_data[metadata][plan_tier]": tier
  });

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `drix-checkout-${user.id}-${tier}-${Math.floor(Date.now() / 60_000)}`
    },
    body: params.toString()
  });

  const data = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
  if (!stripeRes.ok || !data.url) {
    return NextResponse.json(
      { error: data.error?.message || "Could not create Stripe checkout session." },
      { status: 502 }
    );
  }

  return NextResponse.json({ url: data.url });
}
