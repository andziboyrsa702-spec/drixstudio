import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return NextResponse.json(
      { available: false, reason: "Stripe server credentials are not configured in this deployment.", invoices: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!subscription?.stripe_customer_id) {
    return NextResponse.json(
      { available: true, reason: "No Stripe billing history yet for this account.", invoices: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = `https://api.stripe.com/v1/invoices?customer=${encodeURIComponent(subscription.stripe_customer_id)}&limit=24`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${stripeKey}` },
    cache: "no-store",
  });

  if (!res.ok) {
    return NextResponse.json(
      { available: false, reason: "Could not retrieve invoices from Stripe.", invoices: [] },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }

  const payload = await res.json() as {
    data?: Array<{
      id: string;
      number: string | null;
      status: string | null;
      currency: string;
      amount_paid: number;
      amount_due: number;
      created: number;
      hosted_invoice_url: string | null;
      invoice_pdf: string | null;
    }>;
  };

  const invoices = (payload.data ?? []).map(inv => ({
    id: inv.id,
    number: inv.number ?? inv.id,
    status: inv.status ?? "unknown",
    currency: (inv.currency || "usd").toUpperCase(),
    amountPaidCents: inv.amount_paid ?? 0,
    amountDueCents: inv.amount_due ?? 0,
    createdAt: new Date(inv.created * 1000).toISOString(),
    hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
    invoicePdfUrl: inv.invoice_pdf ?? null,
  }));

  return NextResponse.json(
    { available: true, invoices },
    { headers: { "Cache-Control": "no-store" } }
  );
}
