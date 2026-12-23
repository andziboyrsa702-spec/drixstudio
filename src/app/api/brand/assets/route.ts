import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_CLASS = new Set(["logo", "icon", "photo", "graphic", "pattern", "texture", "mockup", "document", "other"]);
const ALLOWED_SURFACES = new Set(["live", "graphics", "podcast", "shorts", "brand_book", "export", "guardian"]);

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const url = new URL(request.url);
  const kitId = url.searchParams.get("kitId")?.trim() ?? "";
  const assetId = url.searchParams.get("assetId")?.trim() ?? "";

  if (assetId) {
    const { data, error } = await supabase
      .from("brand_asset_usage_events")
      .select("id, surface, reference_id, note, created_at")
      .eq("asset_id", assetId)
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) return NextResponse.json({ events: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ events: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
  }

  let query = supabase
    .from("brand_asset_profiles")
    .select("*")
    .eq("owner_id", user.id)
    .limit(250);
  if (kitId) query = query.eq("brand_kit_id", kitId);
  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ profiles: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ profiles: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  // Usage event logger branch
  if (body.kind === "usage") {
    const assetId = typeof body.assetId === "string" ? body.assetId.trim() : "";
    const surface = typeof body.surface === "string" && ALLOWED_SURFACES.has(body.surface) ? body.surface : "brand_book";
    if (!assetId) return NextResponse.json({ error: "assetId is required." }, { status: 400 });
    const { error } = await supabase.from("brand_asset_usage_events").insert({
      asset_id: assetId,
      brand_kit_id: typeof body.brandKitId === "string" ? body.brandKitId : null,
      owner_id: user.id,
      surface,
      reference_id: typeof body.referenceId === "string" ? body.referenceId.slice(0, 120) : null,
      note: typeof body.note === "string" ? body.note.slice(0, 200) : ""
    });
    if (error) return NextResponse.json({ logged: false }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ logged: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const assetId = typeof body.assetId === "string" ? body.assetId.trim() : "";
  if (!assetId) return NextResponse.json({ error: "assetId is required." }, { status: 400 });

  const classification = typeof body.classification === "string" && ALLOWED_CLASS.has(body.classification)
    ? body.classification
    : "logo";
  const tags = Array.isArray(body.tags)
    ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 32)).filter(Boolean).slice(0, 16)
    : [];

  const row = {
    asset_id: assetId,
    brand_kit_id: typeof body.brandKitId === "string" && body.brandKitId ? body.brandKitId : null,
    collection_id: typeof body.collectionId === "string" && body.collectionId ? body.collectionId : null,
    owner_id: user.id,
    classification,
    role: typeof body.role === "string" ? body.role.slice(0, 32) : "logo",
    tags,
    sha256: typeof body.sha256 === "string" ? body.sha256.slice(0, 128) : null,
    phash: typeof body.phash === "string" ? body.phash.slice(0, 32) : null,
    width: typeof body.width === "number" ? Math.round(body.width) : null,
    height: typeof body.height === "number" ? Math.round(body.height) : null,
    has_alpha: typeof body.hasAlpha === "boolean" ? body.hasAlpha : null,
    approval_status: typeof body.approvalStatus === "string" ? body.approvalStatus : "draft"
  };

  const { data, error } = await supabase
    .from("brand_asset_profiles")
    .upsert(row, { onConflict: "asset_id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ profile: null, persisted: false, note: "This feature is temporarily unavailable." }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ profile: data, persisted: true }, { headers: { "Cache-Control": "no-store" } });
}
