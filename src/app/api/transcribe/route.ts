import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

import type { CaptionWordTiming } from "@/lib/types";

export const maxDuration = 60;

type Utterance = {
  id: string;
  start: number;
  end: number;
  speaker: string;
  text: string;
  words?: CaptionWordTiming[];
};

function normalizeWordTimings(
  rawWords: Array<{ word?: string; start?: number; end?: number }>
): CaptionWordTiming[] {
  const out: CaptionWordTiming[] = [];
  for (const raw of rawWords) {
    const token = String(raw?.word ?? "").trim();
    if (!token) continue;
    const start = Number.isFinite(raw.start) ? Math.max(0, Number(raw.start)) : out.length > 0 ? out[out.length - 1].end : 0;
    const end = Number.isFinite(raw.end) ? Math.max(start + 0.04, Number(raw.end)) : start + 0.22;
    // Merge standalone punctuation onto the previous word so cue.text tokens stay 1:1 with cue.words
    if (/^[,.;:!?\u2026)\]"]+$/u.test(token) && out.length > 0) {
      const prev = out[out.length - 1];
      prev.word = `${prev.word}${token}`;
      prev.end = Number(Math.max(prev.end, end).toFixed(3));
      continue;
    }
    // Split multi-word tokens cleanly if a provider returned spaces inside one word slot
    const parts = token.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      out.push({
        word: parts[0],
        start: Number(start.toFixed(3)),
        end: Number(end.toFixed(3))
      });
    } else {
      const step = Math.max(0.05, (end - start) / parts.length);
      for (let i = 0; i < parts.length; i++) {
        out.push({
          word: parts[i],
          start: Number((start + i * step).toFixed(3)),
          end: Number((start + (i + 1) * step).toFixed(3))
        });
      }
    }
  }
  return out;
}

function buildEstimatedWords(text: string, start: number, end: number): CaptionWordTiming[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const safeStart = Math.max(0, start);
  const totalDur = Math.max(0.15, end - safeStart);
  const weights = tokens.map(t => {
    const letters = t.replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, "").length;
    const punctBoost = /[.!?]$/.test(t) ? 2.4 : /[,;:]$/.test(t) ? 1.2 : 0;
    return Math.max(2, letters) + punctBoost;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || tokens.length;
  let cursor = safeStart;
  return tokens.map((word, idx) => {
    const dur = (weights[idx] / totalWeight) * totalDur;
    const wStart = cursor;
    const wEnd = idx === tokens.length - 1 ? safeStart + totalDur : cursor + dur;
    cursor = wEnd;
    return {
      word,
      start: Number(wStart.toFixed(3)),
      end: Number(Math.max(wStart + 0.04, wEnd).toFixed(3))
    };
  });
}

function groupWordsIntoUtterances(
  words: CaptionWordTiming[],
  segments: Array<{ start: number; end: number; text: string }>
): Utterance[] {
  const stamp = Date.now();
  if (words.length === 0) return [];

  if (segments.length > 0) {
    const buckets: CaptionWordTiming[][] = segments.map(() => []);
    let segCursor = 0;
    for (const w of words) {
      const mid = (w.start + w.end) * 0.5;
      while (segCursor < segments.length - 1 && mid > segments[segCursor].end + 0.06) {
        segCursor++;
      }
      buckets[segCursor].push(w);
    }
    const utterances: Utterance[] = [];
    for (let i = 0; i < segments.length; i++) {
      const segWords = buckets[i];
      if (segWords.length > 0) {
        const text = segWords.map(w => w.word).join(" ").trim();
        const start = segWords[0].start;
        const end = Math.max(start + 0.12, segWords[segWords.length - 1].end);
        utterances.push({
          id: `drix-cap-${utterances.length}-${stamp}`,
          start: Number(start.toFixed(3)),
          end: Number(end.toFixed(3)),
          speaker: "",
          text,
          words: segWords
        });
      } else if (segments[i].text.trim()) {
        const sStart = Math.max(0, segments[i].start);
        const sEnd = Math.max(sStart + 0.25, segments[i].end);
        const segText = segments[i].text.trim();
        utterances.push({
          id: `drix-cap-${utterances.length}-${stamp}`,
          start: Number(sStart.toFixed(3)),
          end: Number(sEnd.toFixed(3)),
          speaker: "",
          text: segText,
          words: buildEstimatedWords(segText, sStart, sEnd)
        });
      }
    }
    if (utterances.length > 0) return utterances;
  }

  // Fallback grouping directly from word timings using natural speech pauses & sentence ends
  const utterances: Utterance[] = [];
  let current: CaptionWordTiming[] = [];
  const flush = () => {
    if (current.length === 0) return;
    const start = current[0].start;
    const end = Math.max(start + 0.12, current[current.length - 1].end);
    utterances.push({
      id: `drix-cap-${utterances.length}-${stamp}`,
      start: Number(start.toFixed(3)),
      end: Number(end.toFixed(3)),
      speaker: "",
      text: current.map(w => w.word).join(" "),
      words: current
    });
    current = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = current[current.length - 1];
    if (prev && (w.start - prev.end > 0.5 || current.length >= 8)) {
      flush();
    }
    current.push(w);
    if (/[.!?]$/.test(w.word) && current.length >= 2) {
      flush();
    }
  }
  flush();
  return utterances;
}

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
  form.append("timestamp_granularities[]", "word");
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
        words?: Array<{ word: string; start: number; end: number }>;
        segments?: Array<{ start: number; end: number; text: string }>;
      };
      const segments = (groqJson.segments ?? []).filter(s => s.text && s.text.trim().length > 0);
      const wordTimings = normalizeWordTimings(groqJson.words ?? []);

      if (wordTimings.length > 0) {
        return { ok: true, captions: groupWordsIntoUtterances(wordTimings, segments) };
      }

      if (segments.length > 0) {
        const stamp = Date.now();
        const captions: Utterance[] = segments.map((segment, i) => {
          const start = Number(Math.max(0, segment.start).toFixed(3));
          const end = Number(Math.max(segment.start + 0.25, segment.end).toFixed(3));
          const text = segment.text.trim();
          return {
            id: `drix-cap-${i}-${stamp}`,
            start,
            end,
            speaker: "",
            text,
            words: buildEstimatedWords(text, start, end)
          };
        });
        return { ok: true, captions };
      }
      if (groqJson.text && groqJson.text.trim().length > 0) {
        const text = groqJson.text.trim();
        return {
          ok: true,
          captions: [
            {
              id: `drix-cap-0-${Date.now()}`,
              start: 0,
              end: 4,
              speaker: "",
              text,
              words: buildEstimatedWords(text, 0, 4)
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
    const model = process.env.GEMINI_TRANSCRIPTION_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const langHint = language ? ` Spoken language ISO code: ${language}.` : "";
    const prompt =
      `Transcribe all spoken dialogue in this audio with exact millisecond speech synchronization.${langHint} ` +
      `Return ONLY valid JSON array of objects with fields {"start": number, "end": number, "text": string, "words": [{"word": string, "start": number, "end": number}]} in seconds. ` +
      `Each word's start and end MUST match the exact moment the person speaks that word. ` +
      `Split into natural short phrases (1.5-4 seconds each). If there is no speech, return [].`;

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
    const parsed = JSON.parse(cleaned) as Array<{
      start?: number;
      end?: number;
      text?: string;
      words?: Array<{ word?: string; start?: number; end?: number }>;
    }>;
    if (!Array.isArray(parsed)) return { ok: true, captions: [] };
    const stamp = Date.now();
    const captions: Utterance[] = parsed
      .filter(item => typeof item?.text === "string" && item.text.trim().length > 0)
      .map((item, i) => {
        const start = Number.isFinite(item.start) ? Math.max(0, Number(item.start)) : i * 2.5;
        const end = Number.isFinite(item.end) ? Math.max(start + 0.3, Number(item.end)) : start + 2.5;
        const normalizedWords = Array.isArray(item.words) ? normalizeWordTimings(item.words) : [];
        const text = normalizedWords.length > 0 ? normalizedWords.map(w => w.word).join(" ") : String(item.text).trim();
        const words = normalizedWords.length > 0 ? normalizedWords : buildEstimatedWords(text, start, end);
        const cueStart = words.length > 0 ? words[0].start : start;
        const cueEnd = words.length > 0 ? Math.max(cueStart + 0.15, words[words.length - 1].end) : end;
        return {
          id: `drix-gem-${i}-${stamp}`,
          start: Number(cueStart.toFixed(3)),
          end: Number(cueEnd.toFixed(3)),
          speaker: "",
          text,
          words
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
