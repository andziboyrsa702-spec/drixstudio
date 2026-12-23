import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Layer A — Customer-safe application status summary.
 * Never exposes internal environment variable names, encryption keys, database names or stack traces.
 * Authorised platform administrators use /api/admin/diagnostics for full technical health.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });

  let storageAvailable = true;
  let accountServicesAvailable = true;

  try {
    const { error: profileErr } = await supabase.from("profiles").select("id", { head: true, count: "exact" }).eq("id", user.id);
    if (profileErr) accountServicesAvailable = false;
  } catch {
    accountServicesAvailable = false;
  }

  try {
    const { error: storageErr } = await supabase.storage.from("user-avatars").list(user.id, { limit: 1 });
    if (storageErr) storageAvailable = false;
  } catch {
    storageAvailable = false;
  }

  const allHealthy = accountServicesAvailable && storageAvailable;

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      status: allHealthy ? "available" : "interrupted",
      summary: allHealthy
        ? "All services are available."
        : "Some features are temporarily unavailable. Please try again shortly.",
      checks: [
        {
          id: "account",
          label: "Account & Projects",
          status: accountServicesAvailable ? "healthy" : "warning",
          detail: accountServicesAvailable ? "Available" : "Temporarily unavailable",
        },
        {
          id: "storage",
          label: "Media Storage",
          status: storageAvailable ? "healthy" : "warning",
          detail: storageAvailable ? "Available" : "Temporarily unavailable",
        },
      ],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
