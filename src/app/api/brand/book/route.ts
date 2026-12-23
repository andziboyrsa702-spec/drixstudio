import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import { handleClassifiedError, safeErrorResponse } from "@/lib/server/api-error";
import { normalizeBrandIdentity, type BrandIdentity } from "@/lib/brand-engine";

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const kitId = new URL(request.url).searchParams.get("kitId")?.trim() ?? "";
  if (!kitId) return NextResponse.json({ error: "kitId is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("brand_book_publications")
    .select("id, brand_kit_id, title, version, include_draft, expires_at, revoked_at, created_at")
    .eq("brand_kit_id", kitId)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ publications: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ publications: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "livingBrandBook", "Living Brand Book Publications");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const kitId = typeof body.brandKitId === "string" ? body.brandKitId.trim() : "";
  const expiresDays = Math.max(1, Math.min(365, Number(body.expiresDays) || 30));
  if (!kitId) return NextResponse.json({ error: "brandKitId is required." }, { status: 400 });

  const { data: kitRow, error: kitErr } = await supabase
    .from("brand_kits")
    .select("id, name, description, status, version, identity_data")
    .eq("id", kitId)
    .eq("owner_id", user.id)
    .single();

  if (kitErr || !kitRow) return NextResponse.json({ error: "Brand identity not found." }, { status: 404 });

  const rawToken = crypto.randomBytes(24).toString("base64url");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + expiresDays * 86_400_000).toISOString();

  const snapshot = {
    name: kitRow.name,
    description: kitRow.description,
    status: kitRow.status,
    version: kitRow.version,
    publishedAt: new Date().toISOString(),
    identity: normalizeBrandIdentity(kitRow.identity_data as Partial<BrandIdentity>)
  };

  const { data, error } = await supabase
    .from("brand_book_publications")
    .insert({
      brand_kit_id: kitRow.id,
      owner_id: user.id,
      share_token_hash: tokenHash,
      title: `${kitRow.name} — Brand Book v${kitRow.version}`,
      version: kitRow.version,
      include_draft: Boolean(body.includeDraft),
      snapshot,
      expires_at: expiresAt
    })
    .select("id, title, version, expires_at, created_at")
    .single();

  if (error || !data) {
    return safeErrorResponse("FEATURE_UNAVAILABLE", error);
  }

  return NextResponse.json(
    {
      publication: data,
      sharePath: `/brand/book/${rawToken}`
    },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const { error } = await supabase
    .from("brand_book_publications")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) return handleClassifiedError(error);
  return NextResponse.json({ revoked: true }, { headers: { "Cache-Control": "no-store" } });
}
