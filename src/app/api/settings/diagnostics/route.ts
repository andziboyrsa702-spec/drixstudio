import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const start = Date.now();
  const { error: dbError } = await supabase
    .from("profiles")
    .select("id", { head: true, count: "exact" })
    .eq("id", user.id);
  const dbLatencyMs = Date.now() - start;

  const { data: storageList, error: storageError } = await supabase.storage
    .from("user-avatars")
    .list(user.id, { limit: 1 });

  // Boolean readiness flags only — never expose any secret, token or key material.
  const checks = [
    {
      id: "database",
      label: "Primary Database",
      status: dbError ? "error" : "healthy",
      detail: dbError ? "Query check failed" : `Reachable (${dbLatencyMs} ms)`,
    },
    {
      id: "storage",
      label: "Object Storage",
      status: storageError ? "warning" : "healthy",
      detail: storageError
        ? "Bucket policy check returned an error"
        : `Reachable (${storageList?.length ?? 0} avatar object${(storageList?.length ?? 0) === 1 ? "" : "s"} visible)`,
    },
    {
      id: "billing",
      label: "Billing Service (Stripe)",
      status: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET) ? "healthy" : "warning",
      detail: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
        ? "Server credentials and webhook secret configured"
        : "Missing server credentials or webhook secret",
    },
    {
      id: "billing_zar",
      label: "ZAR Direct Checkout",
      status: Boolean(
        process.env.STRIPE_PRICE_ID_CREATOR_ZAR &&
        process.env.STRIPE_PRICE_ID_PROFESSIONAL_ZAR &&
        process.env.STRIPE_PRICE_ID_STUDIO_ZAR
      ) ? "healthy" : "info",
      detail: Boolean(
        process.env.STRIPE_PRICE_ID_CREATOR_ZAR &&
        process.env.STRIPE_PRICE_ID_PROFESSIONAL_ZAR &&
        process.env.STRIPE_PRICE_ID_STUDIO_ZAR
      )
        ? "ZAR price IDs configured"
        : "Not configured — ZAR plans use quote/manual billing",
    },
    {
      id: "encryption",
      label: "Integration Token Encryption Key",
      status: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim()) ? "healthy" : "warning",
      detail: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim())
        ? "Dedicated PUBLISHING_TOKEN_ENCRYPTION_KEY is set"
        : "Dedicated key unset — fallback derivation active",
    },
    {
      id: "scheduler",
      label: "Publishing Scheduler Cron",
      status: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim()) ? "healthy" : "warning",
      detail: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim())
        ? "Server scheduler secret configured"
        : "PUBLISHING_CRON_SECRET not configured",
    },
    {
      id: "email_delivery",
      label: "Transactional Email Delivery",
      status: Boolean(process.env.RESEND_API_KEY?.trim()) ? "healthy" : "info",
      detail: Boolean(process.env.RESEND_API_KEY?.trim())
        ? "Email provider key configured"
        : "Not configured — team invitations use shareable secure links",
    },
  ];

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      appVersion: process.env.npm_package_version || "0.1.0",
      runtime: process.env.NODE_ENV || "production",
      checks,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
