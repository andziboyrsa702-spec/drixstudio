import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "Invalid link." }, { status: 400 });
  }
  const itemId = new URL(request.url).searchParams.get("itemId")?.trim() ?? "";
  if (!itemId) return NextResponse.json({ error: "itemId required." }, { status: 400 });

  const supabase = createAdminClient();
  const { data: pkg } = await supabase
    .from("delivery_packages")
    .select("id, status, expires_at, revoked_at")
    .eq("share_token_hash", hashToken(token))
    .maybeSingle();

  if (!pkg || pkg.revoked_at || (pkg.expires_at && new Date(pkg.expires_at).getTime() < Date.now())) {
    return NextResponse.json({ error: "Delivery link expired or revoked." }, { status: 404 });
  }

  const { data: item } = await supabase
    .from("delivery_package_items")
    .select("id, bucket_id, object_path, filename")
    .eq("id", itemId)
    .eq("package_id", pkg.id)
    .maybeSingle();
  if (!item) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });

  const { data: signed } = await supabase.storage
    .from(item.bucket_id)
    .createSignedUrl(item.object_path, 600, { download: item.filename });
  if (!signed?.signedUrl) {
    return NextResponse.json({ error: "Could not prepare download." }, { status: 500 });
  }

  await supabase.from("delivery_events").insert({
    package_id: pkg.id,
    item_id: item.id,
    event_type: "downloaded"
  });

  return NextResponse.redirect(signed.signedUrl);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) return NextResponse.json({ error: "Invalid link." }, { status: 400 });

  let body: { decision?: string; note?: string };
  try {
    body = (await request.json()) as { decision?: string; note?: string };
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const decision = body.decision === "approved" ? "approved" : "changes_requested";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 600) : "";

  const supabase = createAdminClient();
  const { data: pkg } = await supabase
    .from("delivery_packages")
    .select("id, revoked_at, expires_at")
    .eq("share_token_hash", hashToken(token))
    .maybeSingle();

  if (!pkg || pkg.revoked_at || (pkg.expires_at && new Date(pkg.expires_at).getTime() < Date.now())) {
    return NextResponse.json({ error: "Delivery link expired or revoked." }, { status: 404 });
  }

  await supabase.from("delivery_packages").update({ status: decision }).eq("id", pkg.id);
  await supabase.from("delivery_events").insert({
    package_id: pkg.id,
    event_type: decision,
    actor_note: note
  });

  return NextResponse.json({ status: decision }, { headers: { "Cache-Control": "no-store" } });
}
