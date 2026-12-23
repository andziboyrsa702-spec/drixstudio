import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbHealthy = false;
  let dbLatencyMs: number | null = null;
  let dbDetail = "Database unreachable";

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("projects").select("id", { head: true, count: "exact" }).limit(1);
    dbLatencyMs = Date.now() - startedAt;
    // Note: anon RLS may return count=0 with no error; treat permission errors honestly
    if (!error) {
      dbHealthy = true;
      dbDetail = `Reachable (${dbLatencyMs} ms)`;
    } else if (error.code === "42501" || /permission/i.test(error.message)) {
      dbHealthy = true;
      dbDetail = `Responding (${dbLatencyMs} ms, RLS active)`;
    } else {
      dbDetail = "Query check failed";
    }
  } catch {
    dbLatencyMs = Date.now() - startedAt;
  }

  const checks = [
    { id: "database", label: "Primary Database", healthy: dbHealthy, detail: dbDetail },
    {
      id: "billing",
      label: "Billing Credentials",
      healthy: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
      detail: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
        ? "Configured"
        : "Missing Stripe server or webhook secrets",
    },
    {
      id: "token_encryption",
      label: "Token Encryption Key",
      healthy: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim()),
      detail: Boolean(process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim())
        ? "Dedicated key set"
        : "Dedicated key unset",
    },
    {
      id: "scheduler",
      label: "Publishing Scheduler Secret",
      healthy: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim()),
      detail: Boolean(process.env.PUBLISHING_CRON_SECRET?.trim())
        ? "Configured"
        : "Unset",
    },
  ];

  const status = dbHealthy ? "ok" : "degraded";
  return NextResponse.json(
    {
      status,
      checkedAt: new Date().toISOString(),
      dbLatencyMs,
      checks,
    },
    { status: dbHealthy ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
