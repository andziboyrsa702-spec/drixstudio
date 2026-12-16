import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

type Utterance = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to transcribe media." }, { status: 401 });
  }

  let body: { projectId?: string; assetId?: string; language?: string; durationSeconds?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Valid JSON body required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const assetId = typeof body.assetId === "string" ? body.assetId : "";
  const clientDurationSec =
    typeof body.durationSeconds === "number" && Number.isFinite(body.durationSeconds) && body.durationSeconds > 0
      ? Math.min(7200, Math.ceil(body.durationSeconds))
      : 0;
  const language =
    typeof body.language === "string" && /^[a-z]{2}$/i.test(body.language.trim())
      ? body.language.trim().toLowerCase()
      : "";
  if (!projectId || !assetId) {
    return NextResponse.json({ error: "projectId and assetId are required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access is required for paid transcription." }, { status: 403 });
  }
  const { data: project, error: projectError } = await supabase
    .from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });

  const groqKey = process.env.GROQ_API_KEY;

  if (!groqKey) {
    return NextResponse.json(
      { error: "DRIX STUDIO Speech-to-Text is not configured on this server." },
      { status: 503 }
    );
  }

  const { data: asset, error: assetError } = await supabase
    .from("media_assets")
    .select("id, project_id, object_path, original_filename, mime_type, duration_ms, size_bytes")
    .eq("id", assetId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (assetError || !asset) {
    return NextResponse.json({ error: "Media asset not found or access denied." }, { status: 404 });
  }
  const dbDurationSeconds = typeof asset.duration_ms === "number" && asset.duration_ms > 0 ? Math.ceil(asset.duration_ms / 1000) : 0;
  const sizeEstimateSec = typeof asset.size_bytes === "number" && asset.size_bytes > 0 ? Math.max(5, Math.min(3600, Math.ceil(asset.size_bytes / 180000))) : 30;
  const durationSeconds = dbDurationSeconds || clientDurationSec || sizeEstimateSec;

  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions")
    .select("plan_tier, status")
     .eq("user_id", project.owner_id)
    .maybeSingle();
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the project owner transcription entitlement." }, { status: 500 });
  const entitlements = getEntitlements(resolvePlanTier(subscription));
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Usage metering is not configured on the server." }, { status: 503 }); }
  const reservation = await admin.rpc("reserve_user_usage", {
    p_user_id: project.owner_id,
    p_project_id: projectId,
    p_metric: "transcription_seconds",
    p_quantity: durationSeconds,
    p_monthly_limit: entitlements.limits.transcriptionMinutesPerMonth * 60
  });
  if (reservation.error) return NextResponse.json({ error: "Could not reserve monthly transcription usage." }, { status: 503 });
  if (!reservation.data) return NextResponse.json({ error: "This transcription would exceed your plan's monthly allowance." }, { status: 429 });
  const releaseReservation = async () => {
    await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
  };

  const { data: signed, error: signErr } = await supabase.storage
    .from("project-media")
    .createSignedUrl(asset.object_path, 300);
  if (signErr || !signed?.signedUrl) {
    await releaseReservation();
    return NextResponse.json({ error: "Could not access private media object." }, { status: 500 });
  }

  try {
    const mediaRes = await fetch(signed.signedUrl);
    if (!mediaRes.ok) {
      await releaseReservation();
      return NextResponse.json({ error: "Failed to stream media for transcription." }, { status: 502 });
    }
    const blob = await mediaRes.blob();
    if (blob.size > 100 * 1024 * 1024) {
      await releaseReservation();
      return NextResponse.json({ error: "DRIX STUDIO Speech-to-Text accepts files up to 100 MB. Compress or split this media and try again." }, { status: 413 });
    }
    const form = new FormData();
    form.append("file", blob, asset.original_filename || "audio.mp4");
    form.append("model", process.env.GROQ_TRANSCRIPTION_MODEL || "whisper-large-v3-turbo");
    form.append("response_format", "verbose_json");
    form.append("timestamp_granularities[]", "segment");
    if (language) {
      form.append("language", language);
    }

    const groqRes = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}` },
      body: form
    });
    if (!groqRes.ok) {
      const detail = (await groqRes.text()).slice(0, 300);
      await releaseReservation();
      return NextResponse.json({ error: `DRIX STUDIO Speech-to-Text error: ${detail}` }, { status: 502 });
    }
    const groqJson = await groqRes.json() as {
      segments?: Array<{ start: number; end: number; text: string }>;
    };
    const captions: Utterance[] = (groqJson.segments ?? []).map((segment, i) => ({
      id: `drix-cap-${i}-${Date.now()}`,
      start: Number(segment.start.toFixed(2)),
      end: Number(segment.end.toFixed(2)),
      speaker: "Speaker",
      text: segment.text.trim()
    }));
    return NextResponse.json({ provider: "DRIX STUDIO Speech-to-Text", captions });
  } catch (err) {
    await releaseReservation();
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transcription request failed." },
      { status: 500 }
    );
  }
}
