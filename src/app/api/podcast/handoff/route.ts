import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUserEditProject } from "@/lib/server-project-access";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { requireUserCapability } from "@/lib/server/capability-guard";

import { sourceRangeValid } from "@/lib/production-core";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Direct Podcast-to-Shorts handoff:
 * Reuses the original source_asset_id, transcript segments, speaker identities,
 * and word-level timings directly in `short_clips` — ZERO duplicate upload or re-transcription.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "multiCamPodcast", "Podcast-to-Shorts Handoff");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({error:"Invalid body."},{status:400});
  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const sourceAssetId = typeof body.sourceAssetId === "string" ? body.sourceAssetId : "";
  const moments = Array.isArray(body.moments) ? body.moments.slice(0, 12) : [];

  if (!UUID.test(projectId) || !UUID.test(sourceAssetId) || moments.length === 0) {
    return NextResponse.json({ error: "Provide a valid project, source video asset, and at least one moment to hand off." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor or owner access is required." }, { status: 403 });
  }

  const { data: project } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const { data: source } = await supabase
    .from("media_assets")
    .select("id, media_type, duration_ms")
    .eq("id", sourceAssetId)
    .eq("project_id", projectId)
    .eq("media_type", "video")
    .maybeSingle();
  if (!source) return NextResponse.json({ error: "Source podcast video not found in this project." }, { status: 404 });

  const allTranscript = Array.isArray(body.transcript) ? body.transcript.slice(0, 10000) : [];
  const rows: Array<{
    id: string;
    project_id: string;
    source_asset_id: string;
    title: string;
    hook_text: string;
    aspect_ratio: string;
    start_seconds: number;
    end_seconds: number;
    approval_status: string;
    analysis_score: number;
    analysis_signals: string[];
    caption_segments: Array<{
      id: string;
      start: number;
      end: number;
      speaker: string;
      text: string;
      words?: Array<{ word: string; start: number; end: number }>;
    }>;
    reframe_config: { panX: number; zoom: number; speed: number; colorPreset: string };
  }> = [];

  for (const item of moments) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const start = typeof m.start === "number" ? m.start : NaN;
    const end = typeof m.end === "number" ? m.end : NaN;
    if (!sourceRangeValid(start,end,source.duration_ms,180) || end <= start + 1) return NextResponse.json({error:"A clip exceeds its source or has invalid timings."},{status:400});
    const title = typeof m.title === "string" && m.title.trim() ? m.title.trim().slice(0, 120) : `Podcast Clip ${rows.length + 1}`;
    const hook = typeof m.hook === "string" ? m.hook.slice(0, 500) : "";

    // Slice & shift existing transcript cues + word-level timings cleanly (no re-transcription!)
    const captionSegments = allTranscript
      .filter((seg): seg is Record<string, unknown> => Boolean(seg && typeof seg === "object"))
      .filter(seg => Number(seg.end) > start && Number(seg.start) < end)
      .slice(0, 200)
      .map((seg, idx) => {
        const segStart = Math.max(0, Number((Math.max(Number(seg.start), start) - start).toFixed(2)));
        const segEnd = Math.min(end-start, Math.max(segStart, Number((Math.min(Number(seg.end), end) - start).toFixed(2))));
        const rawWords = Array.isArray(seg.words) ? seg.words.slice(0, 1000) : [];
        const words = rawWords
          .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === "object"))
          .filter(w => Number(w.end) > start && Number(w.start) < end)
          .map(w => ({
            word: String(w.word ?? ""),
            start: Math.max(0, Number((Number(w.start) - start).toFixed(2))),
            end: Math.min(end-start, Number((Math.min(Number(w.end), end) - start).toFixed(2))),
          })).filter(w=>w.end>w.start);
        return {
          id: `handoff-${rows.length}-${idx}`,
          start: segStart,
          end: segEnd,
          speaker: typeof seg.speaker === "string" ? seg.speaker : "",
          text: String(seg.text ?? "").slice(0,4000).trim(),
          ...(words.length > 0 ? { words } : {}),
        };
      })
      .filter(c => c.text.length > 0 && c.end > c.start);

    rows.push({
      id: crypto.randomUUID(),
      project_id: projectId,
      source_asset_id: sourceAssetId,
      title,
      hook_text: hook,
      aspect_ratio: "9:16",
      start_seconds: start,
      end_seconds: end,
      approval_status: "pending",
      analysis_score: typeof m.score === "number" && Number.isFinite(m.score) ? Math.max(0, Math.min(100, Math.round(m.score))) : 0,
      analysis_signals: ["Sent from Podcast Studio", ...(captionSegments.length > 0 ? ["Reused episode transcript"] : [])],
      caption_segments: captionSegments,
      reframe_config: { panX: 0, zoom: 120, speed: 1, colorPreset: "Rec.709 Neutral" },
    });
  }

  if (rows.length === 0) {
    return NextResponse.json({ error: "No valid clip time ranges provided." }, { status: 400 });
  }

  const { entitlements, error: subscriptionError } = await getEffectiveEntitlementsForUser(supabase, project.owner_id);
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner Shorts allowance." }, { status: 500 });
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }

  const reservation = await admin.rpc("reserve_user_usage", {
    p_user_id: project.owner_id,
    p_project_id: projectId,
    p_metric: "short_generated",
    p_quantity: rows.length,
    p_monthly_limit: entitlements.limits.shortsPerMonth,
  });
  if (reservation.error) return NextResponse.json({ error: "Could not reserve monthly Shorts usage." }, { status: 503 });
  if (!reservation.data) return NextResponse.json({ error: "This handoff would exceed the monthly Shorts allowance." }, { status: 429 });

  const { error: insertErr } = await supabase.from("short_clips").insert(rows);
  if (insertErr) {
    await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
    return NextResponse.json({ error: "Could not create Short candidates from this episode." }, { status: 500 });
  }

  // Record lineage gracefully (non-blocking if migration pending)
  void supabase.from("podcast_to_shorts_handoffs").insert({
    project_id: projectId,
    source_asset_id: sourceAssetId,
    created_by: user.id,
    short_clip_ids: rows.map(r => r.id),
    reused_transcript: allTranscript.length > 0,
    moment_count: rows.length,
  });

  return NextResponse.json(
    {
      created: rows.length,
      clipIds: rows.map(r => r.id),
      href: `/shorts?project=${encodeURIComponent(projectId)}`,
    },
    { status: 201 }
  );
}
