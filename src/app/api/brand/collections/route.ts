import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleClassifiedError } from "@/lib/server/api-error";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const kitId = new URL(request.url).searchParams.get("kitId")?.trim() ?? "";
  if (!kitId) return NextResponse.json({ error: "kitId is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("brand_collections")
    .select("id, brand_kit_id, name, description, sort_order, created_at")
    .eq("brand_kit_id", kitId)
    .eq("owner_id", user.id)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ collections: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ collections: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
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

  const kitId = typeof body.brandKitId === "string" ? body.brandKitId.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 200) : "";
  if (!kitId || !name) return NextResponse.json({ error: "brandKitId and name are required." }, { status: 400 });

  const { data, error } = await supabase
    .from("brand_collections")
    .insert({ brand_kit_id: kitId, owner_id: user.id, name, description })
    .select("id, brand_kit_id, name, description, sort_order, created_at")
    .single();

  if (error) return handleClassifiedError(error);
  return NextResponse.json({ collection: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const { error } = await supabase
    .from("brand_collections")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) return handleClassifiedError(error);
  return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
