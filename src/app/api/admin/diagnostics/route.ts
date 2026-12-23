import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/server/platform-admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Layer B — Restricted internal diagnostics (platform administrators with security.view + AAL2 MFA ONLY).
 * Never exposed to ordinary users or public endpoints.
 */
export async function GET() {
  const auth = await requirePlatformAdmin("security.view");
  if (!auth.ok) return auth.response;
  const { admin } = auth.ctx;

  const startedAt = Date.now();
  const { error: dbError } = await admin.from("profiles").select("id", { head: true, count: "exact" }).limit(1);
  const dbLatencyMs = Date.now() - startedAt;

  const checks = [
    {
      id: "database",
      label: "Primary Database",
      status: dbError ? "error" : "healthy",
      detail: dbError ? dbError.code || "Query failed" : `Reachable (${dbLatencyMs} ms)`,
    },
    {
      id: "billing",
      label: "Billing Credentials",
      status: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET) ? "healthy" : "warning",
      detail: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
        ? "Server credentials configured"
        : "Missing STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET",
    },
    {
      id: "encryption",
      label: "Token Encryption Key",
      status: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim()) ? "healthy" : "warning",
      detail: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim())
        ? "Dedicated key configured"
        : "Dedicated key unset — fallback active",
    },
    {
      id: "scheduler",
      label: "Scheduler Secret",
      status: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim()) ? "healthy" : "warning",
      detail: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim())
        ? "Configured"
        : "PUBLISHING_CRON_SECRET unset",
    },
    {
      id: "email",
      label: "Transactional Email",
      status: Boolean(process.env.RESEND_API_KEY?.trim()) ? "healthy" : "info",
      detail: Boolean(process.env.RESEND_API_KEY?.trim()) ? "Configured" : "RESEND_API_KEY unset",
    },
  ];

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      runtime: process.env.NODE_ENV || "production",
      dbLatencyMs,
      checks,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
