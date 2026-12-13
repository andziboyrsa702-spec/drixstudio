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

  let body: { projectId?: string; assetId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Valid JSON body required." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const assetId = typeof body.assetId === "string" ? body.assetId : "";
  if (!projectId || !assetId) {
    return NextResponse.json({ error: "projectId and assetId are required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Project owner or editor access is required for paid transcription." }, { status: 403 });
  }
  const { data: project, error: projectError } = await supabase
    .from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });

  const deepgramKey = process.env.DEEPGRAM_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!deepgramKey && !openaiKey) {
    return NextResponse.json(
      {
        error:
          "Cloud transcription provider is not configured. Set DEEPGRAM_API_KEY (recommended for speaker diarization) or OPENAI_API_KEY in your server environment, or import an .SRT/.VTT file directly.",
        missingCredentials: ["DEEPGRAM_API_KEY", "OPENAI_API_KEY"]
      },
      { status: 503 }
    );
  }

  const { data: asset, error: assetError } = await supabase
    .from("media_assets")
    .select("id, project_id, object_path, original_filename, mime_type, duration_ms")
    .eq("id", assetId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (assetError || !asset) {
    return NextResponse.json({ error: "Media asset not found or access denied." }, { status: 404 });
  }
  const durationSeconds = typeof asset.duration_ms === "number" ? Math.ceil(asset.duration_ms / 1000) : 0;
  if (durationSeconds <= 0) {
    return NextResponse.json({ error: "This asset has no verified duration metadata. Re-upload it through Media Library to enable accurate transcription metering." }, { status: 422 });
  }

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
    if (deepgramKey) {
      const dgRes = await fetch(
        "https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&diarize=true&utterances=true&punctuate=true",
        {
          method: "POST",
          headers: {
            Authorization: `Token ${deepgramKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ url: signed.signedUrl })
        }
      );
      if (!dgRes.ok) {
        const detail = (await dgRes.text()).slice(0, 300);
        await releaseReservation();
        return NextResponse.json({ error: `Deepgram error: ${detail}` }, { status: 502 });
      }
      const dgJson = (await dgRes.json()) as {
        results?: {
          utterances?: Array<{
            start: number;
            end: number;
            speaker?: number;
            transcript: string;
          }>;
        };
      };
      const utterances: Utterance[] = (dgJson.results?.utterances ?? []).map((u, i) => ({
        id: `dg-${i}-${Date.now()}`,
        start: Number(u.start.toFixed(2)),
        end: Number(u.end.toFixed(2)),
        speaker: typeof u.speaker === "number" ? `Speaker ${u.speaker + 1}` : "Speaker",
        text: u.transcript.trim()
      }));
      return NextResponse.json({ provider: "deepgram", captions: utterances });
    }

    // Fallback: OpenAI Whisper API
    const mediaRes = await fetch(signed.signedUrl);
    if (!mediaRes.ok) {
      await releaseReservation();
      return NextResponse.json({ error: "Failed to stream media for transcription." }, { status: 502 });
    }
    const blob = await mediaRes.blob();
    const form = new FormData();
    form.append("file", blob, asset.original_filename || "audio.mp4");
    form.append("model", "whisper-1");
    form.append("response_format", "verbose_json");

    const oaiRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiKey}` },
      body: form
    });
    if (!oaiRes.ok) {
      const detail = (await oaiRes.text()).slice(0, 300);
      await releaseReservation();
      return NextResponse.json({ error: `OpenAI Whisper error: ${detail}` }, { status: 502 });
    }
    const oaiJson = (await oaiRes.json()) as {
      segments?: Array<{ start: number; end: number; text: string }>;
    };
    const captions: Utterance[] = (oaiJson.segments ?? []).map((s, i) => ({
      id: `oai-${i}-${Date.now()}`,
      start: Number(s.start.toFixed(2)),
      end: Number(s.end.toFixed(2)),
      speaker: "Speaker",
      text: s.text.trim()
    }));
    return NextResponse.json({ provider: "openai", captions });
  } catch (err) {
    await releaseReservation();
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transcription request failed." },
      { status: 500 }
    );
  }
}
