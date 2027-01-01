import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/capability-guard";
import { handleClassifiedError, safeErrorResponse } from "@/lib/server/api-error";

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: packages, error } = await supabase
    .from("delivery_packages")
    .select("id, project_id, title, client_name, client_email, version, status, notes, expires_at, revoked_at, created_at, delivery_package_items(id, kind, label, version_label, filename, size_bytes)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ packages: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const pkgIds = (packages ?? []).map((p) => p.id);
  const { data: events } = pkgIds.length
    ? await supabase
        .from("delivery_events")
        .select("package_id, event_type, actor_note, created_at")
        .in("package_id", pkgIds)
    : { data: [] };

  const enriched = (packages ?? []).map((p) => {
    const pkgEvents = (events ?? []).filter((e) => e.package_id === p.id);
    return {
      ...p,
      downloads: pkgEvents.filter((e) => e.event_type === "downloaded").length,
      views: pkgEvents.filter((e) => e.event_type === "viewed").length,
      lastClientNote: pkgEvents.find((e) => e.actor_note)?.actor_note ?? ""
    };
  });

  return NextResponse.json({ packages: enriched, tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "clientDeliveryPackages", "Client Delivery Packages");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  const exportIds = Array.isArray(body.exportIds)
    ? body.exportIds.filter((id): id is string => typeof id === "string")
    : [];
  const expiresDays = Math.max(1, Math.min(365, Number(body.expiresDays) || 14));
  if (!title) return NextResponse.json({ error: "Package title is required." }, { status: 400 });

  const rawToken = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + expiresDays * 86_400_000).toISOString();

  const { data: pkg, error } = await supabase
    .from("delivery_packages")
    .insert({
      owner_id: user.id,
      project_id: typeof body.projectId === "string" && body.projectId ? body.projectId : null,
      title,
      client_name: typeof body.clientName === "string" ? body.clientName.trim().slice(0, 120) : "",
      client_email: typeof body.clientEmail === "string" ? body.clientEmail.trim().slice(0, 160) : "",
      status: "sent",
      share_token_hash: hashToken(rawToken),
      notes: typeof body.notes === "string" ? body.notes.slice(0, 1500) : "",
      expires_at: expiresAt
    })
    .select("id, title, client_name, status, version, expires_at, created_at")
    .single();

  if (error || !pkg) {
    return safeErrorResponse("FEATURE_UNAVAILABLE", error);
  }

  if (exportIds.length > 0) {
    const { data: renders } = await supabase
      .from("render_jobs")
      .select("id, output_bucket, output_path, output_mime_type, output_size_bytes").neq("job_type","proxy")
      .in("id", exportIds);
    const itemsToInsert = (renders ?? [])
      .filter((r) => r.output_path)
      .map((r, idx) => ({
        package_id: pkg.id,
        owner_id: user.id,
        kind: "video",
        label: `Master Export ${idx + 1}`,
        version_label: `v${pkg.version}`,
        filename: String(r.output_path).split("/").pop() || `master-${idx + 1}.mp4`,
        bucket_id: r.output_bucket,
        object_path: r.output_path,
        mime_type: r.output_mime_type,
        size_bytes: r.output_size_bytes,
        sort_order: idx
      }));
    if (itemsToInsert.length > 0) {
      await supabase.from("delivery_package_items").insert(itemsToInsert);
    }
  }

  return NextResponse.json(
    { package: pkg, sharePath: `/delivery/${rawToken}` },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.action === "revoke") {
    patch.status = "revoked";
    patch.revoked_at = new Date().toISOString();
  } else {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  const { error } = await supabase.from("delivery_packages").update(patch).eq("id", id).eq("owner_id", user.id);
  if (error) return handleClassifiedError(error);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
