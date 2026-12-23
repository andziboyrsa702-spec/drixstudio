import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Layer A — Customer-safe service availability endpoint.
 * Never exposes database providers, table names, latency, env variable names or internal secrets.
 * Detailed diagnostics live strictly at /api/admin/diagnostics (platform admin + AAL2 MFA only).
 */
export async function GET() {
  let available = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("projects").select("id", { head: true, count: "exact" }).limit(1);
    available = !error || error.code === "42501" || /permission/i.test(error.message);
  } catch {
    available = false;
  }

  return NextResponse.json(
    {
      status: available ? "ok" : "degraded",
      message: available
        ? "All services are available."
        : "Some features are temporarily unavailable. Please try again shortly.",
      checkedAt: new Date().toISOString(),
    },
    {
      status: available ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
