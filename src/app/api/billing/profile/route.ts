import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeBillingProfile } from "@/lib/billing-intelligence";

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("billing_profiles"));
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data, error } = await supabase
    .from("billing_profiles")
    .select("company_name, billing_email, tax_id, country_code, address_line1, city, postal_code, currency_preference, monthly_alert_pct, storage_alert_pct, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json(
        { profile: sanitizeBillingProfile({ billing_email: user.email ?? "" }), migrationPending: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json({ error: "Could not load billing profile." }, { status: 500 });
  }

  return NextResponse.json(
    {
      profile: data ?? sanitizeBillingProfile({ billing_email: user.email ?? "" }),
      migrationPending: false,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const profile = sanitizeBillingProfile(body.profile ?? body);
  const { error } = await supabase
    .from("billing_profiles")
    .upsert({ user_id: user.id, ...profile, updated_at: new Date().toISOString() }, { onConflict: "user_id" });

  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not save billing profile." }, { status: 500 });
  }

  return NextResponse.json({ saved: true, profile });
}
