import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/capability-guard";
import { canUserEditProject } from "@/lib/server-project-access";
import { getUserConnectionWithSecrets } from "@/lib/social-connections-store";
import { buildIdempotencyKey } from "@/lib/publishing-engine";
import { performYouTubeResumableUpload } from "@/lib/server/publishing-providers";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in before publishing." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "directPublishing", "Direct YouTube Publishing");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 });
  }

  const exportId = typeof body.exportId === "string" ? body.exportId : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
  const description = typeof body.description === "string" ? body.description.slice(0, 5000) : "";
  const visibility =
    body.visibility === "public" || body.visibility === "private" ? body.visibility : "unlisted";
  const tags = Array.isArray(body.tags)
    ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 30)
    : [];
  const categoryId = typeof body.categoryId === "string" && /^\d{1,3}$/.test(body.categoryId) ? body.categoryId : undefined;
  const thumbnailDataUrl = typeof body.thumbnailDataUrl === "string" ? body.thumbnailDataUrl : null;
  const publishAtIso =
    typeof body.publishAt === "string" && !Number.isNaN(Date.parse(body.publishAt))
      ? new Date(body.publishAt).toISOString()
      : null;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(exportId) || !title) {
    return NextResponse.json({ error: "Select a finished export and provide a title." }, { status: 400 });
  }

  const { data: job, error: jobError } = await supabase
    .from("render_jobs")
    .select("id, project_id, status, output_bucket, output_path, output_mime_type, output_size_bytes").neq("job_type","proxy")
    .eq("id", exportId)
    .maybeSingle();
  if (jobError || !job) return NextResponse.json({ error: "Export not found or access denied." }, { status: 404 });
  if (job.status !== "succeeded" || !job.output_path || job.output_mime_type !== "video/mp4") {
    return NextResponse.json({ error: "Only completed MP4 exports can be published." }, { status: 409 });
  }
  if (!(await canUserEditProject(supabase, user.id, job.project_id))) {
    return NextResponse.json({ error: "Project owner or editor access is required to publish this export." }, { status: 403 });
  }
  const size = Number(job.output_size_bytes ?? 0);
  if (!Number.isSafeInteger(size) || size < 1 || size > 2_000_000_000) {
    return NextResponse.json({ error: "Export size is invalid or exceeds the supported 2 GB upload limit." }, { status: 413 });
  }

  const idempotencyKey =
    typeof body.idempotencyKey === "string" && body.idempotencyKey.length >= 8
      ? body.idempotencyKey.slice(0, 160)
      : buildIdempotencyKey({ exportId, platform: "youtube", title, scheduledFor: publishAtIso });

  // Prevent duplicate publications when publishing_jobs migration is active
  const { data: existingJob } = await supabase
    .from("publishing_jobs")
    .select("id, status, published_url, provider_post_id")
    .eq("owner_id", user.id)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
  if (existingJob?.status === "published" && existingJob.published_url) {
    return NextResponse.json({
      jobId: existingJob.id,
      videoId: existingJob.provider_post_id,
      url: existingJob.published_url,
      status: "published",
      duplicatePrevented: true
    });
  }

  const connection = await getUserConnectionWithSecrets(user.id, "youtube");
  if (!connection) {
    return NextResponse.json({ error: "Connect your YouTube account before publishing." }, { status: 409 });
  }

  // Create/track persistent publishing_jobs record (best effort if migration isn't pushed yet)
  let trackedJobId: string | null = null;
  const { data: createdJob } = await supabase
    .from("publishing_jobs")
    .upsert(
      {
        owner_id: user.id,
        project_id: job.project_id,
        export_id: job.id,
        platform: "youtube",
        connection_account_id: connection.accountId,
        connection_account_name: connection.accountName,
        idempotency_key: idempotencyKey,
        status: "uploading",
        progress_percent: 15,
        scheduled_for: publishAtIso,
        timezone: typeof body.timezone === "string" ? body.timezone.slice(0, 64) : "UTC",
        metadata: { title, description, visibility, tags, categoryId, hasThumbnail: Boolean(thumbnailDataUrl) },
        attempt_count: 1
      },
      { onConflict: "owner_id,idempotency_key" }
    )
    .select("id")
    .single();
  if (createdJob?.id) trackedJobId = createdJob.id;

  const { data: signed, error: signedError } = await supabase.storage
    .from(job.output_bucket)
    .createSignedUrl(job.output_path, 900);
  if (signedError || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not create a secure export download URL." }, { status: 500 });
  }

  try {
    const result = await performYouTubeResumableUpload({
      userId: user.id,
      signedVideoUrl: signed.signedUrl,
      sizeBytes: size,
      title,
      description,
      visibility,
      tags,
      categoryId,
      publishAtIso,
      thumbnailDataUrl
    });

    if (trackedJobId) {
      await supabase
        .from("publishing_jobs")
        .update({
          status: publishAtIso ? "scheduled" : "published",
          progress_percent: 100,
          provider_post_id: result.videoId,
          published_url: result.url,
          published_at: publishAtIso ? null : new Date().toISOString(),
          provider_response: {
            thumbnailUploaded: result.thumbnailUploaded,
            thumbnailError: result.thumbnailError ?? null
          }
        })
        .eq("id", trackedJobId)
        .eq("owner_id", user.id);
    }

    return NextResponse.json(
      {
        jobId: trackedJobId,
        videoId: result.videoId,
        url: result.url,
        thumbnailUploaded: result.thumbnailUploaded,
        thumbnailError: result.thumbnailError,
        status: publishAtIso ? "scheduled" : "uploaded"
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "YouTube publishing failed.";
    console.error("[DRIX YouTube Publish]", message.slice(0, 400));
    if (trackedJobId) {
      await supabase
        .from("publishing_jobs")
        .update({ status: "failed", error_message: "Publication could not be completed. Verify your connected account and try again." })
        .eq("id", trackedJobId)
        .eq("owner_id", user.id);
    }
    return NextResponse.json(
      { error: "We couldn't complete this publication right now. Please try again.", jobId: trackedJobId },
      { status: 502 }
    );
  }
}
