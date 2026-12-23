import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ incidents: [], migrationPending: false }, { headers: { "Cache-Control": "no-store" } });

  const { data, error } = await supabase
    .from("system_incidents")
    .select("id, title, severity, status, affected_modules, summary, started_at, resolved_at")
    .order("started_at", { ascending: false })
    .limit(20);

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205" || error.message?.includes("system_incidents")) {
      return NextResponse.json({ incidents: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ incidents: [], error: "Could not load incidents." }, { status: 500 });
  }
  return NextResponse.json({ incidents: data ?? [], migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
}
