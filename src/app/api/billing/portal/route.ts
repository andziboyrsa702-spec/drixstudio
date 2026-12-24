import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeErrorResponse } from "@/lib/server/api-error";

export const runtime = "nodejs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.drixstudio.drixelsa.co.za").replace(/\/$/, "");

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage your subscription." }, { status: 401 });

  const { data: subscription, error } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load your billing account." }, { status: 500 });
  if (!subscription?.stripe_customer_id) {
    return NextResponse.json({ error: "No DRIX STUDIO billing profile is linked to this account yet." }, { status: 409 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return NextResponse.json({ error: "DRIX STUDIO Billing is not configured." }, { status: 503 });

  const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `drix-portal-${user.id}-${Math.floor(Date.now() / 60_000)}`
    },
    body: new URLSearchParams({
      customer: subscription.stripe_customer_id,
      return_url: `${SITE_URL}/billing`
    }).toString(),
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({})) as { url?: string; error?: { message?: string } };
  if (!response.ok || !payload.url) {
    return safeErrorResponse("PAYMENT_FAILED", payload.error?.message || "Billing portal failed.", 502);
  }
  return NextResponse.json({ url: payload.url });
}
