import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeRetryDelayMs, nextStatusAfterFailure } from "@/lib/publishing-engine";
import { performYouTubeResumableUpload, uploadMetaVideoOrReel } from "@/lib/server/publishing-providers";

export const runtime = "nodejs";
export const maxDuration = 120;

function verifyCronSecret(request: Request): boolean {
  const expected = process.env.PUBLISHING_CRON_SECRET?.trim() ?? "";
  if (!expected) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export async function POST(request: Request) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "Unauthorized scheduler call." }, { status: 401 });
  }
  if (!process.env.SUPABASE_SECRET_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server admin credentials not configured." }, { status: 503 });
  }

  const supabase = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data: dueJobs, error } = await supabase
    .from("publishing_jobs")
    .select("*")
    .or(`and(status.eq.scheduled,scheduled_for.lte.${nowIso}),and(status.eq.queued),and(status.eq.failed,next_retry_at.lte.${nowIso})`)
    .order("scheduled_for", { ascending: true, nullsFirst: true })
    .limit(5);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const processed: Array<{ id: string; status: string; error?: string }> = [];

  for (const job of dueJobs ?? []) {
    const attempt = (Number(job.attempt_count) || 0) + 1;
    await supabase
      .from("publishing_jobs")
      .update({ status: "uploading", attempt_count: attempt, locked_at: nowIso, locked_by: "scheduler" })
      .eq("id", job.id);

    try {
      if (!job.export_id) throw new Error("Missing export reference.");
      const { data: render } = await supabase
        .from("render_jobs")
        .select("output_bucket, output_path, output_size_bytes, status").neq("job_type","proxy")
        .eq("id", job.export_id)
        .single();
      if (!render || render.status !== "succeeded" || !render.output_path) {
        throw new Error("Referenced export is not ready.");
      }

      const { data: signed } = await supabase.storage
        .from(render.output_bucket)
        .createSignedUrl(render.output_path, 900);
      if (!signed?.signedUrl) throw new Error("Could not sign export download URL.");

      const meta = (job.metadata ?? {}) as Record<string, unknown>;
      const title = String(meta.title ?? "Untitled Release");
      const description = String(meta.description ?? "");

      if (job.platform === "youtube") {
        const res = await performYouTubeResumableUpload({
          userId: job.owner_id,
          signedVideoUrl: signed.signedUrl,
          sizeBytes: Number(render.output_size_bytes ?? 0),
          title,
          description,
          visibility: meta.visibility === "public" || meta.visibility === "private" ? meta.visibility : "unlisted"
        });
        await supabase
          .from("publishing_jobs")
          .update({
            status: "published",
            progress_percent: 100,
            provider_post_id: res.videoId,
            published_url: res.url,
            published_at: new Date().toISOString(),
            error_message: null
          })
          .eq("id", job.id);
        processed.push({ id: job.id, status: "published" });
      } else if (job.platform === "facebook" || job.platform === "instagram") {
        const res = await uploadMetaVideoOrReel({
          userId: job.owner_id,
          platform: job.platform,
          signedVideoUrl: signed.signedUrl,
          title,
          description
        });
        await supabase
          .from("publishing_jobs")
          .update({
            status: "published",
            progress_percent: 100,
            provider_post_id: res.postId,
            published_url: res.url,
            published_at: new Date().toISOString(),
            error_message: null
          })
          .eq("id", job.id);
        processed.push({ id: job.id, status: "published" });
      } else {
        await supabase
          .from("publishing_jobs")
          .update({
            status: "dead_letter",
            error_message: `Direct automated upload for ${job.platform} is not enabled. Use the release package.`
          })
          .eq("id", job.id);
        processed.push({ id: job.id, status: "dead_letter" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Scheduled publishing failed.";
      const nextStatus = nextStatusAfterFailure(attempt, Number(job.max_attempts) || 3);
      const retryAt = nextStatus === "failed" ? new Date(Date.now() + computeRetryDelayMs(attempt)).toISOString() : null;
      await supabase
        .from("publishing_jobs")
        .update({ status: nextStatus, error_message: msg.slice(0, 500), next_retry_at: retryAt })
        .eq("id", job.id);
      processed.push({ id: job.id, status: nextStatus, error: msg });
    }
  }

  return NextResponse.json({ processedCount: processed.length, processed }, { headers: { "Cache-Control": "no-store" } });
}
