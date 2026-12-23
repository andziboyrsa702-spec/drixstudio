import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import { handleClassifiedError, safeErrorResponse } from "@/lib/server/api-error";
import { buildIdempotencyKey, isPublishingPlatformId, validateReleaseMetadata } from "@/lib/publishing-engine";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data, error } = await supabase
    .from("publishing_jobs")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ jobs: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ jobs: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "directPublishing", "Direct Publishing & Scheduler");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const platform = typeof body.platform === "string" ? body.platform.toLowerCase() : "";
  if (!isPublishingPlatformId(platform)) {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }

  const exportId = typeof body.exportId === "string" ? body.exportId : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description : "";
  const scheduledFor =
    typeof body.scheduledFor === "string" && !Number.isNaN(Date.parse(body.scheduledFor))
      ? new Date(body.scheduledFor).toISOString()
      : null;
  const timezone = typeof body.timezone === "string" ? body.timezone.slice(0, 64) : "UTC";
  const status = body.asDraft ? "draft" : scheduledFor ? "scheduled" : "queued";

  const validation = validateReleaseMetadata({ platform, title, description, scheduledFor });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.errors[0], errors: validation.errors }, { status: 400 });
  }

  const idempotencyKey = buildIdempotencyKey({ exportId: exportId || "manual", platform, title, scheduledFor });

  const { data, error } = await supabase
    .from("publishing_jobs")
    .upsert(
      {
        owner_id: user.id,
        project_id: typeof body.projectId === "string" && body.projectId ? body.projectId : null,
        export_id: exportId || null,
        platform,
        idempotency_key: idempotencyKey,
        status,
        scheduled_for: scheduledFor,
        timezone,
        metadata: {
          title,
          description,
          hashtags: typeof body.hashtags === "string" ? body.hashtags : "",
          visibility: typeof body.visibility === "string" ? body.visibility : "unlisted",
          chapters: typeof body.chapters === "string" ? body.chapters : ""
        }
      },
      { onConflict: "owner_id,idempotency_key" }
    )
    .select("*")
    .single();

  if (error) {
    return safeErrorResponse("FEATURE_UNAVAILABLE", error);
  }
  return NextResponse.json({ job: data, warnings: validation.warnings }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "directPublishing", "Direct Publishing & Scheduler");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "Job id is required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.action === "cancel") patch.status = "cancelled";
  else if (body.action === "retry") {
    patch.status = "queued";
    patch.next_retry_at = null;
    patch.error_message = null;
  } else if (body.action === "reschedule" && typeof body.scheduledFor === "string" && !Number.isNaN(Date.parse(body.scheduledFor))) {
    patch.scheduled_for = new Date(body.scheduledFor).toISOString();
    patch.status = "scheduled";
    if (typeof body.timezone === "string") patch.timezone = body.timezone.slice(0, 64);
  } else {
    return NextResponse.json({ error: "Unsupported job action." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("publishing_jobs")
    .update(patch)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();

  if (error) return handleClassifiedError(error);
  return NextResponse.json({ job: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const { error } = await supabase
    .from("publishing_jobs")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .in("status", ["draft", "cancelled", "dead_letter"]);

  if (error) return handleClassifiedError(error);
  return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
