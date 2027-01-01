import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { canUserEditProject } from "@/lib/server-project-access";

import {normalizeProduction} from "@/lib/shorts-production";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type CaptionCue = { id: string; start: number; end: number; speaker: string; text: string };

function validCue(value: unknown): value is CaptionCue {
  if (!value || typeof value !== "object") return false;
  const cue = value as Record<string, unknown>;
  return typeof cue.id === "string" &&
    typeof cue.start === "number" && Number.isFinite(cue.start) && cue.start >= 0 &&
    typeof cue.end === "number" && Number.isFinite(cue.end) && cue.end > cue.start &&
    typeof cue.text === "string" && cue.text.trim().length > 0 && cue.text.length <= 600 &&
    (cue.speaker === undefined || typeof cue.speaker === "string") &&
    (cue.words === undefined || (Array.isArray(cue.words) && cue.words.length <= 300 && cue.words.every(word => {
      if (!word || typeof word !== "object") return false;
      const w = word as Record<string, unknown>;
      return typeof w.word === "string" && w.word.length <= 200 &&
        typeof w.start === "number" && Number.isFinite(w.start) &&
        typeof w.end === "number" && Number.isFinite(w.end) && w.end > w.start;
    })));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to load Shorts projects." }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const projectId = params.get("projectId") ?? "";
  const sourceAssetId = params.get("sourceAssetId") ?? "";
  if (!UUID.test(projectId) || !UUID.test(sourceAssetId)) {
    return NextResponse.json({ error: "Valid project and source asset IDs are required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("short_clips")
    .select("id, project_id, source_asset_id, title, hook_text, aspect_ratio, start_seconds, end_seconds, reframe_config, approval_status, analysis_score, analysis_signals, caption_segments, render_job_id, created_at, updated_at")
    .eq("project_id", projectId)
    .eq("source_asset_id", sourceAssetId)
    .order("start_seconds", { ascending: true });

  if (error) return NextResponse.json({ error: "Could not load saved Shorts candidates." }, { status: 500 });
  return NextResponse.json({ clips: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save Shorts candidates." }, { status: 401 });

  const raw = await request.text();
  if (raw.length > 2_000_000) return NextResponse.json({ error: "Shorts session payload is too large." }, { status: 413 });

  let body: Record<string, unknown>;
  try { body = JSON.parse(raw) as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 }); }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const sourceAssetId = typeof body.sourceAssetId === "string" ? body.sourceAssetId : "";
  const clips = body.clips;
  if (!UUID.test(projectId) || !UUID.test(sourceAssetId) || !Array.isArray(clips) || clips.length > 40) {
    return NextResponse.json({ error: "A valid project, source asset and up to 40 clips are required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access is required to save Shorts candidates." }, { status: 403 });
  }
  const { data: project, error: projectError } = await supabase
    .from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });

  const { data: source, error: sourceError } = await supabase
    .from("media_assets")
    .select("id, project_id, media_type, duration_ms")
    .eq("id", sourceAssetId)
    .eq("project_id", projectId)
    .eq("media_type", "video")
    .maybeSingle();
  if (sourceError || !source) return NextResponse.json({ error: "Source video not found or access denied." }, { status: 404 });

  const rows = [];
  for (const value of clips) {
    if (!value || typeof value !== "object") return NextResponse.json({ error: "A Shorts candidate is invalid." }, { status: 400 });
    const clip = value as Record<string, unknown>;
    const id = typeof clip.id === "string" ? clip.id : "";
    const start = clip.start;
    const end = clip.end;
    const title = typeof clip.title === "string" ? clip.title.trim() : "";
    const hook = typeof clip.hook === "string" ? clip.hook : "";
    const status = clip.status;
    const score = clip.score;
    const captions = Array.isArray(clip.captions) ? clip.captions : [];
    const signals = Array.isArray(clip.signals) ? clip.signals : [];
    const settings = clip.settings && typeof clip.settings === "object" ? clip.settings as Record<string, unknown> : {};

    if (!UUID.test(id) || typeof start !== "number" || !Number.isFinite(start) || start < 0 ||
      typeof end !== "number" || !Number.isFinite(end) || end <= start || end - start > 180 ||
      (source.duration_ms && end * 1000 > source.duration_ms + 1000) ||
      !title || title.length > 120 || hook.length > 500 ||
      !["pending", "approved", "rejected"].includes(String(status)) ||
      typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100 ||
      captions.length > 500 || !captions.every(validCue) ||
      signals.length > 12 || !signals.every(item => typeof item === "string" && item.length <= 80)) {
      return NextResponse.json({ error: "A Shorts candidate contains invalid timing, metadata or captions." }, { status: 400 });
    }

    const panX = typeof settings.panX === "number" ? Math.max(-50, Math.min(50, settings.panX)) : 0;
    const zoom = typeof settings.zoom === "number" ? Math.max(100, Math.min(250, settings.zoom)) : 120;
    const speed = typeof settings.speed === "number" ? Math.max(0.5, Math.min(2, settings.speed)) : 1;
    const colorPreset = typeof settings.colorPreset === "string" && settings.colorPreset.length <= 60 ? settings.colorPreset : "Rec.709 Neutral";
    const captionStyle = settings.captionStyle && typeof settings.captionStyle === "object" ? settings.captionStyle : {};
    const logoAssetId = typeof settings.logoAssetId === "string" && UUID.test(settings.logoAssetId) ? settings.logoAssetId : "";
    const musicAssetId = typeof settings.musicAssetId === "string" && UUID.test(settings.musicAssetId) ? settings.musicAssetId : "";
    const production=normalizeProduction(settings.production,end-start);
    const dubAssetId=typeof settings.dubAssetId==="string"&&UUID.test(settings.dubAssetId)?settings.dubAssetId:"";
    const musicVolume = typeof settings.musicVolume === "number" ? Math.max(0, Math.min(1, settings.musicVolume)) : 0.24;
    const logoScale = typeof settings.logoScale === "number" ? Math.max(5, Math.min(40, settings.logoScale)) : 16;
    const logoX = typeof settings.logoX === "number" ? Math.max(0, Math.min(100, settings.logoX)) : 84;
    const logoY = typeof settings.logoY === "number" ? Math.max(0, Math.min(100, settings.logoY)) : 12;
    const logoOpacity = typeof settings.logoOpacity === "number" ? Math.max(5, Math.min(100, settings.logoOpacity)) : 88;

    rows.push({
      id,
      project_id: projectId,
      source_asset_id: sourceAssetId,
      title,
      hook_text: hook,
      aspect_ratio: ["9:16", "4:5", "1:1", "16:9"].includes(String(clip.aspect)) ? clip.aspect : "9:16",
      start_seconds: start,
      end_seconds: end,
      approval_status: status,
      analysis_score: score,
      analysis_signals: signals,
      caption_segments: captions,
      reframe_config: { panX, zoom, speed, colorPreset, captionStyle, logoAssetId, musicAssetId, musicVolume, logoScale, logoX, logoY, logoOpacity, production,dubAssetId },
      updated_at: new Date().toISOString()
    });
  }

  if (new Set(rows.map(row => row.id)).size !== rows.length) {
    return NextResponse.json({ error: "Shorts candidate IDs must be unique." }, { status: 400 });
  }

  const linkedIds = [...new Set(rows.flatMap(row => [row.reframe_config.logoAssetId, row.reframe_config.musicAssetId,row.reframe_config.dubAssetId,...row.reframe_config.production.broll.map(b=>b.assetId)]).filter(Boolean))];
  if (linkedIds.length) {
    const { data: linkedAssets, error: linkedError } = await supabase
      .from("media_assets")
      .select("id, media_type, project_id,duration_ms")
      .in("id", linkedIds)
      .eq("project_id", projectId);
    if (linkedError || (linkedAssets ?? []).length !== linkedIds.length) {
      return NextResponse.json({ error: "A selected logo or music asset is not available in this project." }, { status: 400 });
    }
    for (const row of rows) {
      for(const b of row.reframe_config.production.broll){const a=linkedAssets?.find(x=>x.id===b.assetId&&x.media_type==="video");if(!a||!a.duration_ms||b.sourceStart+b.duration>a.duration_ms/1000+.01)return NextResponse.json({error:"Invalid B-roll source or trim."},{status:400});}
      if(row.reframe_config.dubAssetId&&!linkedAssets?.some(x=>x.id===row.reframe_config.dubAssetId&&x.media_type==="audio"))return NextResponse.json({error:"Dub must be project audio."},{status:400});
      const logoId = row.reframe_config.logoAssetId;
      const musicId = row.reframe_config.musicAssetId;
      if (logoId && !linkedAssets?.some(asset => asset.id === logoId && asset.media_type === "image")) {
        return NextResponse.json({ error: "The selected brand logo must be an image in this project." }, { status: 400 });
      }
      if (musicId && !linkedAssets?.some(asset => asset.id === musicId && asset.media_type === "audio")) {
        return NextResponse.json({ error: "The selected soundtrack must be audio in this project." }, { status: 400 });
      }
    }
  }

  const { data: existing, error: existingError } = await supabase
    .from("short_clips")
    .select("id")
    .eq("project_id", projectId)
    .eq("source_asset_id", sourceAssetId);
  if (existingError) return NextResponse.json({ error: "Could not reconcile saved Shorts candidates." }, { status: 500 });

  const existingIds = new Set((existing ?? []).map(row => row.id));
  const newClipCount = rows.filter(row => !existingIds.has(row.id)).length;
  const { entitlements, error: subscriptionError } = await getEffectiveEntitlementsForUser(supabase, project.owner_id);
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner's Shorts allowance." }, { status: 500 });
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }
  let usageReservationId: string | null = null;
  if (newClipCount > 0) {
    const reservation = await admin.rpc("reserve_user_usage", {
      p_user_id: project.owner_id,
      p_project_id: projectId,
      p_metric: "short_generated",
      p_quantity: newClipCount,
      p_monthly_limit: entitlements.limits.shortsPerMonth
    });
    if (reservation.error) return NextResponse.json({ error: "Could not reserve monthly Shorts usage." }, { status: 503 });
    if (!reservation.data) return NextResponse.json({ error: "This would exceed the project's monthly Shorts allowance." }, { status: 429 });
    usageReservationId = reservation.data;
  }

  if (rows.length) {
    const { error } = await supabase.from("short_clips").upsert(rows, { onConflict: "id" });
    if (error) {
      if (usageReservationId) await admin.from("usage_records").delete().eq("id", usageReservationId).eq("user_id", project.owner_id);
      return NextResponse.json({ error: "Could not save Shorts candidates." }, { status: 400 });
    }
  }

  const keepIds = new Set(rows.map(row => row.id));
  const staleIds = (existing ?? []).map(row => row.id).filter(id => !keepIds.has(id));
  if (staleIds.length) {
    const { error } = await supabase.from("short_clips").delete().in("id", staleIds);
    if (error) return NextResponse.json({ error: "Candidates saved, but removed clips could not be reconciled." }, { status: 409 });
  }

  return NextResponse.json({ saved: rows.length, removed: staleIds.length });
}
