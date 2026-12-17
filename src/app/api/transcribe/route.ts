import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

export const maxDuration = 60;

type Utterance = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
};

async function transcribeWithGroq(
  blob: Blob,
  filename: string,
  language: string,
  groqKey: string
): Promise<{ ok: true; captions: Utterance[] } | { ok: false; error: string }> {
  // Groq Whisper enforces a 25 MB upload limit on standard tiers
  if (blob.size > 24.5 * 1024 * 1024) {
    return { ok: false, error: "Audio payload exceeds 24.5 MB Groq Whisper limit." };
  }
  const form = new FormData();
  form.append("file", blob, filename || "audio.wav");
  form.append("model", process.env.GROQ_TRANSCRIPTION_MODEL || "whisper-large-v3-turbo");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");
  if (language) {
    form.append("language", language);
  }

  const describeErr = (err: unknown, fallback: string) => {
    if (!(err instanceof Error)) return fallback;
    const cause = (err as Error & { cause?: { message?: string; code?: string } }).cause;
    const extra = cause?.code || cause?.message;
    return extra ? `${err.message} (${extra})` : err.message;
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const groqRes = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${groqKey}` },
        body: form,
        signal: AbortSignal.timeout(45000)
      });
      if (!groqRes.ok) {
        const detail = (await groqRes.text()).slice(0, 260);
        if (attempt === 0 && groqRes.status >= 500) continue;
        return { ok: false, error: `Groq Whisper (${groqRes.status}): ${detail}` };
      }
      const groqJson = (await groqRes.json()) as {
        text?: string;
        segments?: Array<{ start: number; end: number; text: string }>;
      };
      const segments = (groqJson.segments ?? []).filter(s => s.text && s.text.trim().length > 0);
      if (segments.length > 0) {
        const captions: Utterance[] = segments.map((segment, i) => ({
          id: `drix-cap-${i}-${Date.now()}`,
          start: Number(Math.max(0, segment.start).toFixed(2)),
          end: Number(Math.max(segment.start + 0.25, segment.end).toFixed(2)),
          speaker: "Speaker",
          text: segment.text.trim()
        }));
        return { ok: true, captions };
      }
      if (groqJson.text && groqJson.text.trim().length > 0) {
        return {
          ok: true,
          captions: [
            {
              id: `drix-cap-0-${Date.now()}`,
              start: 0,
              end: 4,
              speaker: "Speaker",
              text: groqJson.text.trim()
            }
          ]
        };
      }
      return { ok: true, captions: [] };
    } catch (err) {
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 350));
        continue;
      }
      return { ok: false, error: describeErr(err, "Groq request failed") };
    }
  }
  return { ok: false, error: "Groq transcription failed after retry." };
}

async function transcribeWithGemini(
  blob: Blob,
  mimeType: string,
  language: string,
  geminiKey: string
): Promise<{ ok: true; captions: Utterance[] } | { ok: false; error: string }> {
  if (blob.size > 18 * 1024 * 1024) {
    return { ok: false, error: "Audio payload too large for inline Gemini transcription." };
  }
  try {
    const ab = await blob.arrayBuffer();
    const b64 = Buffer.from(ab).toString("base64");
    const safeMime = mimeType && mimeType.includes("/") ? mimeType.split(";")[0].trim() : "audio/wav";
    const model = process.env.GEMINI_TRANSCRIPTION_MODEL || "gemini-2.5-flash";
    const langHint = language ? ` Spoken language ISO code: ${language}.` : "";
    const prompt =
      `Transcribe all spoken dialogue in this audio accurately.${langHint} ` +
      `Return ONLY valid JSON array of objects with exact fields {"start": number, "end": number, "text": string} in seconds. ` +
      `Split into natural short phrases (2-6 seconds each). If there is no speech, return [].`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { inlineData: { mimeType: safeMime, data: b64 } },
                { text: prompt }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 260);
      return { ok: false, error: `Gemini Audio (${res.status}): ${detail}` };
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned) as Array<{ start?: number; end?: number; text?: string }>;
    if (!Array.isArray(parsed)) return { ok: true, captions: [] };
    const captions: Utterance[] = parsed
      .filter(item => typeof item?.text === "string" && item.text.trim().length > 0)
      .map((item, i) => {
        const start = Number.isFinite(item.start) ? Math.max(0, Number(item.start)) : i * 2.5;
        const end = Number.isFinite(item.end) ? Math.max(start + 0.3, Number(item.end)) : start + 2.5;
        return {
          id: `drix-gem-${i}-${Date.now()}`,
          start: Number(start.toFixed(2)),
          end: Number(end.toFixed(2)),
          speaker: "Speaker",
          text: String(item.text).trim()
        };
      });
    return { ok: true, captions };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gemini audio request failed" };
  }
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to transcribe media." }, { status: 401 });
  }

  const groqKey = process.env.GROQ_API_KEY?.trim() || "";
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (!groqKey && !geminiKey) {
    return NextResponse.json(
      { error: "DRIX STUDIO Speech-to-Text is not configured on this server." },
      { status: 503 }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let projectId = "";
  let assetId = "";
  let language = "";
  let clientDurationSec = 0;
  let uploadedFile: Blob | null = null;
  let uploadedFilename = "audio.wav";
  let uploadedMime = "audio/wav";

  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      projectId = String(formData.get("projectId") ?? "").trim();
      assetId = String(formData.get("assetId") ?? "").trim();
      const rawLang = String(formData.get("language") ?? "").trim();
      language = /^[a-z]{2}$/i.test(rawLang) ? rawLang.toLowerCase() : "";
      const rawDur = Number(formData.get("durationSeconds") ?? 0);
      clientDurationSec = Number.isFinite(rawDur) && rawDur > 0 ? Math.min(7200, Math.ceil(rawDur)) : 0;
      const fileEntry = formData.get("file");
      if (fileEntry && typeof fileEntry !== "string") {
        uploadedFile = fileEntry;
        uploadedFilename = fileEntry.name || "audio.wav";
        uploadedMime = fileEntry.type || "audio/wav";
      }
    } catch {
      return NextResponse.json({ error: "Could not read uploaded audio form payload." }, { status: 400 });
    }
  } else {
    let body: { projectId?: string; assetId?: string; language?: string; durationSeconds?: number };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Valid JSON or multipart audio body required." }, { status: 400 });
    }
    projectId = typeof body.projectId === "string" ? body.projectId : "";
    assetId = typeof body.assetId === "string" ? body.assetId : "";
    clientDurationSec =
      typeof body.durationSeconds === "number" && Number.isFinite(body.durationSeconds) && body.durationSeconds > 0
        ? Math.min(7200, Math.ceil(body.durationSeconds))
        : 0;
    language =
      typeof body.language === "string" && /^[a-z]{2}$/i.test(body.language.trim())
        ? body.language.trim().toLowerCase()
        : "";
  }

  if (!projectId || (!assetId && !uploadedFile)) {
    return NextResponse.json({ error: "projectId and either audio file or assetId are required." }, { status: 400 });
  }
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json(
      { error: "Project owner or editor access is required for transcription." },
      { status: 403 }
    );
  }
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("owner_id")
    .eq("id", projectId)
    .maybeSingle();
  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });
  }

  // Optional asset lookup when transcribing from cloud storage (JSON mode)
  let dbAsset: {
    id: string;
    object_path: string;
    original_filename: string | null;
    mime_type: string | null;
    duration_ms: number | null;
    size_bytes: number | null;
  } | null = null;

  if (!uploadedFile && assetId) {
    const { data: asset, error: assetError } = await supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, mime_type, duration_ms, size_bytes")
      .eq("id", assetId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (assetError || !asset) {
      return NextResponse.json({ error: "Media asset not found or still syncing to cloud." }, { status: 404 });
    }
    dbAsset = asset;
  }

  const dbDurationSeconds =
    dbAsset && typeof dbAsset.duration_ms === "number" && dbAsset.duration_ms > 0
      ? Math.ceil(dbAsset.duration_ms / 1000)
      : 0;
  const sizeEstimateSec =
    dbAsset && typeof dbAsset.size_bytes === "number" && dbAsset.size_bytes > 0
      ? Math.max(5, Math.min(3600, Math.ceil(dbAsset.size_bytes / 180000)))
      : 30;
  const durationSeconds = dbDurationSeconds || clientDurationSec || sizeEstimateSec;

  // Enforce plan metering when service role key is configured (production); gracefully bypass in local dev without service role key
  let releaseReservation = async () => {};
  const hasAdminKey = Boolean(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (hasAdminKey) {
    const { data: subscription, error: subscriptionError } = await supabase
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", project.owner_id)
      .maybeSingle();
    if (subscriptionError) {
      return NextResponse.json({ error: "Could not verify project transcription entitlement." }, { status: 500 });
    }
    const entitlements = getEntitlements(resolvePlanTier(subscription));
    const admin = createAdminClient();
    const reservation = await admin.rpc("reserve_user_usage", {
      p_user_id: project.owner_id,
      p_project_id: projectId,
      p_metric: "transcription_seconds",
      p_quantity: durationSeconds,
      p_monthly_limit: entitlements.limits.transcriptionMinutesPerMonth * 60
    });
    if (reservation.error) {
      return NextResponse.json({ error: "Could not reserve monthly transcription usage." }, { status: 503 });
    }
    if (!reservation.data) {
      return NextResponse.json({ error: "This transcription would exceed your plan's monthly allowance." }, { status: 429 });
    }
    releaseReservation = async () => {
      await admin.from("usage_records").delete().eq("id", reservation.data).eq("user_id", project.owner_id);
    };
  }

  try {
    let audioBlob = uploadedFile;
    let filename = uploadedFilename;
    let mimeType = uploadedMime;

    if (!audioBlob && dbAsset) {
      const { data: signed, error: signErr } = await supabase.storage
        .from("project-media")
        .createSignedUrl(dbAsset.object_path, 300);
      if (signErr || !signed?.signedUrl) {
        await releaseReservation();
        return NextResponse.json({ error: "Could not access private media object." }, { status: 500 });
      }
      const mediaRes = await fetch(signed.signedUrl, { signal: AbortSignal.timeout(30000) });
      if (!mediaRes.ok) {
        await releaseReservation();
        return NextResponse.json({ error: "Failed to stream media for transcription." }, { status: 502 });
      }
      audioBlob = await mediaRes.blob();
      filename = dbAsset.original_filename || "audio.mp4";
      mimeType = dbAsset.mime_type || audioBlob.type || "video/mp4";
    }

    if (!audioBlob || audioBlob.size === 0) {
      await releaseReservation();
      return NextResponse.json({ error: "No audio data found to transcribe." }, { status: 400 });
    }
    if (audioBlob.size > 100 * 1024 * 1024) {
      await releaseReservation();
      return NextResponse.json(
        { error: "Media file exceeds 100 MB transcription cap. Use a shorter clip or trim first." },
        { status: 413 }
      );
    }

    const errors: string[] = [];

    if (groqKey) {
      const groqResult = await transcribeWithGroq(audioBlob, filename, language, groqKey);
      if (groqResult.ok) {
        return NextResponse.json({
          provider: "DRIX STUDIO Speech-to-Text (Groq Whisper)",
          captions: groqResult.captions
        });
      }
      errors.push(groqResult.error);
    }

    if (geminiKey) {
      const gemResult = await transcribeWithGemini(audioBlob, mimeType, language, geminiKey);
      if (gemResult.ok) {
        return NextResponse.json({
          provider: "DRIX STUDIO Speech-to-Text (Gemini Audio)",
          captions: gemResult.captions
        });
      }
      errors.push(gemResult.error);
    }

    await releaseReservation();
    return NextResponse.json(
      { error: errors.join(" · ") || "Speech-to-Text engines could not transcribe this audio." },
      { status: 502 }
    );
  } catch (err) {
    await releaseReservation();
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transcription request failed." },
      { status: 500 }
    );
  }
}
