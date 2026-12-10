import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view connected accounts." }, { status: 401 });
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("social_connections")
    .select("platform, provider_account_id, account_name, expires_at")
    .eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not load connected accounts." }, { status: 500 });
  return NextResponse.json({
    connections: (data ?? []).map((row: { platform: string; provider_account_id: string; account_name: string; expires_at: string | null }) => ({
      platform: row.platform,
      accountId: row.provider_account_id,
      accountName: row.account_name,
      expiresAt: row.expires_at
    }))
  }, { headers: { "Cache-Control": "no-store" } });
}
