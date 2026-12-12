import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { COLOR_PRESETS, DEFAULT_CLIP_AUDIO, DEFAULT_COLOR_GRADE } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to render a Short." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 }); }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const clipId = typeof body.clipId === "string" ? body.clipId : "";
  if (!UUID.test(projectId) || !UUID.test(clipId)) {
    return NextResponse.json({ error: "Valid project and candidate IDs are required." }, { status: 400 });
  }

  const { data: clip, error: clipError } = await supabase
    .from("short_clips")
    .select("id, project_id, source_asset_id, title, hook_text, aspect_ratio, start_seconds, end_seconds, reframe_config, approval_status, caption_segments")
    .eq("id", clipId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (clipError || !clip) return NextResponse.json({ error: "Short candidate not found or access denied." }, { status: 404 });
  if (clip.approval_status !== "approved") {
    return NextResponse.json({ error: "Approve this candidate before rendering." }, { status: 409 });
  }

  const { data: asset, error: assetError } = await supabase
    .from("media_assets")
    .select("id, project_id, media_type, duration_ms")
    .eq("id", clip.source_asset_id)
    .eq("project_id", projectId)
    .maybeSingle();
  if (assetError || !asset || asset.media_type !== "video") {
    return NextResponse.json({ error: "The source video is unavailable for this project." }, { status: 404 });
  }

  if (clip.start_seconds < 0 || clip.end_seconds <= clip.start_seconds ||
    (asset.duration_ms && clip.end_seconds * 1000 > asset.duration_ms + 1000)) {
    return NextResponse.json({ error: "The saved trim range is outside the source duration." }, { status: 400 });
  }

  const settings = clip.reframe_config && typeof clip.reframe_config === "object"
    ? clip.reframe_config as Record<string, unknown> : {};
  const presetName = typeof settings.colorPreset === "string" ? settings.colorPreset : "Rec.709 Neutral";
  const grade = COLOR_PRESETS[presetName] ?? DEFAULT_COLOR_GRADE;
  const captionStyle = settings.captionStyle && typeof settings.captionStyle === "object"
    ? settings.captionStyle as Record<string, unknown> : {};
  const captions = Array.isArray(clip.caption_segments) ? clip.caption_segments : [];

  const timeline = [{
    assetId: clip.source_asset_id,
    trackId: "V1",
    startTime: 0,
    trimStart: clip.start_seconds,
    trimEnd: clip.end_seconds,
    speed: typeof settings.speed === "number" ? Math.max(0.5, Math.min(2, settings.speed)) : 1,
    transitionIn: "none",
    transform: {
      scale: typeof settings.zoom === "number" ? Math.max(100, Math.min(250, settings.zoom)) : 120,
      x: typeof settings.panX === "number" ? Math.max(-50, Math.min(50, settings.panX)) : 0,
      y: 0,
      rotation: 0,
      opacity: 100,
      flipH: false
    },
    chromaKey: { enabled: false },
    color: { ...DEFAULT_COLOR_GRADE, ...grade },
    audio: { ...DEFAULT_CLIP_AUDIO },
    sequenceMeta: {
      aspectRatio: clip.aspect_ratio,
      fps: 30,
      resolution: "1080p",
      captions,
      captionStyle: {
        fontSize: typeof captionStyle.fontSize === "number" ? Math.max(14, Math.min(48, captionStyle.fontSize)) : 22,
        position: ["top", "center", "bottom"].includes(String(captionStyle.position)) ? captionStyle.position : "bottom",
        background: captionStyle.background !== false,
        uppercase: captionStyle.uppercase === true
      }
    }
  }];

  const { data: job, error: jobError } = await supabase
    .from("render_jobs")
    .insert({ project_id: projectId, created_by: user.id, input_timeline: timeline })
    .select("id, status, created_at")
    .single();
  if (jobError || !job) return NextResponse.json({ error: "Could not queue this Short for rendering." }, { status: 400 });

  const { error: linkError } = await supabase
    .from("short_clips")
    .update({ render_job_id: job.id, updated_at: new Date().toISOString() })
    .eq("id", clip.id)
    .eq("project_id", projectId);
  if (linkError) return NextResponse.json({ error: "Render was queued, but the candidate link could not be updated." }, { status: 409 });

  return NextResponse.json({ job }, { status: 202 });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to check render status." }, { status: 401 });

  const jobId = new URL(request.url).searchParams.get("jobId") ?? "";
  if (!UUID.test(jobId)) return NextResponse.json({ error: "A valid render job ID is required." }, { status: 400 });

  const { data: job, error } = await supabase
    .from("render_jobs")
    .select("id, project_id, status, progress, output_bucket, output_path, error_message, created_at, finished_at")
    .eq("id", jobId)
    .maybeSingle();
  if (error || !job) return NextResponse.json({ error: "Render job not found or access denied." }, { status: 404 });

  let downloadUrl: string | null = null;
  if (job.status === "succeeded" && job.output_path) {
    const { data: signed, error: signedError } = await supabase.storage
      .from(job.output_bucket)
      .createSignedUrl(job.output_path, 3600);
    if (signedError) return NextResponse.json({ error: "The completed render is unavailable for download." }, { status: 502 });
    downloadUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json({
    job: {
      id: job.id,
      status: job.status,
      progress: job.progress,
      errorMessage: job.error_message,
      downloadUrl,
      createdAt: job.created_at,
      finishedAt: job.finished_at
    }
  }, { headers: { "Cache-Control": "no-store" } });
}
