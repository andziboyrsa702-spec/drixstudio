import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runDrixAi } from "@/lib/server/drix-ai";

export const maxDuration = 60;

type SampledFrameInput = {
  frameIndex: number;
  timeSec: number;
  imageDataUrl: string;
};

type DetectedFaceOutput = {
  id: string;
  frameIndex: number;
  timeSec: number;
  label: string;
  /** Normalized 0..1 center X of face */
  cx: number;
  /** Normalized 0..1 center Y of face */
  cy: number;
  /** Normalized 0..1 width of face box */
  w: number;
  /** Normalized 0..1 height of face box */
  h: number;
  /** Estimated likelihood 0..1 this person is actively speaking */
  speakingScore: number;
};

function clamp01(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Number(n.toFixed(4))));
}

function parseJsonSafe<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    const arrStart = raw.indexOf("[");
    const arrEnd = raw.lastIndexOf("]");
    if (arrStart >= 0 && arrEnd > arrStart) {
      try {
        return JSON.parse(raw.slice(arrStart, arrEnd + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function detectFacesWithGemini(frames: SampledFrameInput[], speakerHint: string) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;
  if (!key) {
    return { ok: false as const, status: 503, error: "Gemini Vision is not configured on this server (missing GEMINI_API_KEY). Use Local Face Detection or Click-to-Pin Face instead." };
  }

  const modelCandidates = Array.from(
    new Set(
      [
        process.env.GEMINI_VISION_MODEL?.trim(),
        process.env.GEMINI_MODEL?.trim(),
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash"
      ].filter((m): m is string => Boolean(m))
    )
  );
  const parts: Array<Record<string, unknown>> = [];

  for (const frame of frames) {
    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(frame.imageDataUrl.trim());
    if (!match) continue;
    const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
    parts.push({ text: `FRAME index=${frame.frameIndex} timeSec=${frame.timeSec.toFixed(2)}` });
    parts.push({ inlineData: { mimeType, data: match[2] } });
  }

  if (parts.length === 0) {
    return { ok: false as const, status: 400, error: "No valid JPEG/PNG/WebP frames provided." };
  }

  const instruction = [
    "You are a broadcast multi-camera AI director inside DRIX STUDIO.",
    "Inspect every provided video frame and locate EVERY visible human speaker face.",
    speakerHint ? `Known speaker hint: ${speakerHint.slice(0, 200)}` : "",
    "For each face in each frame return normalized coordinates relative to the full image (0 to 1):",
    "- frameIndex: integer matching the FRAME index above",
    "- timeSec: number matching the FRAME timeSec",
    "- label: consistent short speaker label left-to-right (e.g. 'Speaker 1', 'Speaker 2', or matching known name)",
    "- cx: horizontal center of the person's face (0..1)",
    "- cy: vertical center of the person's face (0..1)",
    "- w: face width (0.06..0.85)",
    "- h: face height (0.08..0.90)",
    "- speakingScore: 0..1 estimate that this person is actively speaking (open mouth, talking gesture, facing camera/mic, engaged expression)",
    'Return STRICT JSON ONLY in this exact format: {"faces":[{"frameIndex":0,"timeSec":0,"label":"Speaker 1","cx":0.3,"cy":0.35,"w":0.16,"h":0.24,"speakingScore":0.85}]}'
  ].filter(Boolean).join("\n");

  parts.push({ text: instruction });

  let lastStatus = 502;
  let lastError = "Gemini Vision request failed.";
  let data: {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  } | null = null;
  let usedModel = modelCandidates[0] || "gemini-3.5-flash-lite";

  for (const model of modelCandidates) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    if (response.ok) {
      data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      usedModel = model;
      break;
    }

    const detail = (await response.text()).slice(0, 240);
    lastStatus = response.status;
    lastError = `Gemini Vision (${response.status}): ${detail}`;
    // Try next candidate only when model is unavailable/deprecated (404)
    if (response.status !== 404) break;
  }

  if (!data) {
    return { ok: false as const, status: lastStatus, error: lastError };
  }
  const rawText = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") ?? "{}";
  const parsed = parseJsonSafe<{ faces?: Array<Record<string, unknown>> }>(rawText);
  const rawFaces = Array.isArray(parsed?.faces) ? parsed.faces : [];

  const faces: DetectedFaceOutput[] = rawFaces.slice(0, 40).map((f, idx) => {
    const frameIndex = typeof f.frameIndex === "number" ? Math.max(0, Math.round(f.frameIndex)) : 0;
    const matchedFrame = frames.find(fr => fr.frameIndex === frameIndex) ?? frames[0];
    return {
      id: `ai-face-${frameIndex}-${idx}`,
      frameIndex: matchedFrame?.frameIndex ?? frameIndex,
      timeSec: matchedFrame?.timeSec ?? clamp01(f.timeSec, 0) * 3600,
      label: typeof f.label === "string" && f.label.trim() ? f.label.trim().slice(0, 32) : `Speaker ${idx + 1}`,
      cx: clamp01(f.cx, 0.5),
      cy: clamp01(f.cy, 0.38),
      w: Math.max(0.06, Math.min(0.9, clamp01(f.w, 0.18))),
      h: Math.max(0.08, Math.min(0.9, clamp01(f.h, 0.28))),
      speakingScore: clamp01(f.speakingScore, 0.5)
    };
  });

  return { ok: true as const, model: usedModel, faces };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const mode = typeof body.mode === "string" ? body.mode : "";

  if (mode === "detect-speaker-faces") {
    const rawFrames = Array.isArray(body.frames) ? body.frames : [];
    const frames: SampledFrameInput[] = rawFrames
      .slice(0, 6)
      .map((item, idx) => {
        const rec = item as Record<string, unknown>;
        return {
          frameIndex: typeof rec.frameIndex === "number" ? Math.round(rec.frameIndex) : idx,
          timeSec: typeof rec.timeSec === "number" && Number.isFinite(rec.timeSec) ? Math.max(0, rec.timeSec) : 0,
          imageDataUrl: typeof rec.imageDataUrl === "string" ? rec.imageDataUrl : ""
        };
      })
      .filter(f => f.imageDataUrl.length > 100 && f.imageDataUrl.length < 750_000);

    if (frames.length === 0) {
      return NextResponse.json(
        { error: "Provide 1–6 JPEG/PNG/WebP video frame snapshots (under 750 KB each)." },
        { status: 400 }
      );
    }

    const speakerHint = typeof body.speakerHint === "string" ? body.speakerHint.trim() : "";
    try {
      const result = await detectFacesWithGemini(frames, speakerHint);
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      return NextResponse.json(
        {
          provider: "gemini-vision",
          model: result.model,
          faces: result.faces
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "AI face detection failed." },
        { status: 502 }
      );
    }
  }

  if (mode === "show-notes-and-clips") {
    const transcript = typeof body.transcript === "string" ? body.transcript.trim().slice(0, 11500) : "";
    const episodeTitle = typeof body.episodeTitle === "string" ? body.episodeTitle.trim().slice(0, 160) : "Podcast Episode";
    const durationSec = typeof body.durationSec === "number" && Number.isFinite(body.durationSec) ? Math.max(0, body.durationSec) : 0;

    if (transcript.length < 20) {
      return NextResponse.json(
        { error: "Transcribe the episode first (or provide at least 20 characters of transcript)." },
        { status: 400 }
      );
    }

    const prompt = [
      `Analyze this podcast episode ("${episodeTitle}", duration ~${Math.round(durationSec)}s) and return STRICT JSON ONLY.`,
      `JSON schema:`,
      `{`,
      `  "titles": ["5 punchy high-retention episode titles"],`,
      `  "summary": "2-3 sentence engaging episode description",`,
      `  "takeaways": ["4-6 concise bullet takeaways"],`,
      `  "chapters": [{"timeSec": 0, "title": "Chapter title"}],`,
      `  "viralClips": [{"start": 0, "end": 45, "title": "Clip title", "hook": "Opening hook line", "reason": "Why it performs well as a short"}]`,
      `}`,
      `Rules: Keep viralClips between 20 and 60 seconds each, within episode duration. Return ONLY JSON.`
    ].join("\n");

    try {
      const aiRes = await runDrixAi({
        task: "multicam",
        prompt,
        context: transcript,
        preferredProvider: "auto"
      });
      const parsed = parseJsonSafe<{
        titles?: string[];
        summary?: string;
        takeaways?: string[];
        chapters?: Array<{ timeSec?: number; title?: string }>;
        viralClips?: Array<{ start?: number; end?: number; title?: string; hook?: string; reason?: string }>;
      }>(aiRes.text);

      if (!parsed) {
        return NextResponse.json(
          { error: "DRIX AI returned non-JSON show notes. Try again." },
          { status: 502 }
        );
      }

      return NextResponse.json(
        {
          provider: aiRes.provider,
          model: aiRes.model,
          fallbackUsed: aiRes.fallbackUsed,
          titles: Array.isArray(parsed.titles) ? parsed.titles.slice(0, 6).map(String) : [],
          summary: typeof parsed.summary === "string" ? parsed.summary : "",
          takeaways: Array.isArray(parsed.takeaways) ? parsed.takeaways.slice(0, 8).map(String) : [],
          chapters: Array.isArray(parsed.chapters)
            ? parsed.chapters.slice(0, 20).map(ch => ({
                timeSec: typeof ch.timeSec === "number" ? Math.max(0, Math.round(ch.timeSec)) : 0,
                title: typeof ch.title === "string" ? ch.title.slice(0, 80) : "Segment"
              }))
            : [],
          viralClips: Array.isArray(parsed.viralClips)
            ? parsed.viralClips.slice(0, 6).map(clip => {
                const start = typeof clip.start === "number" ? Math.max(0, clip.start) : 0;
                const end = typeof clip.end === "number" ? Math.max(start + 10, clip.end) : start + 35;
                return {
                  start: Number(start.toFixed(1)),
                  end: Number(end.toFixed(1)),
                  title: typeof clip.title === "string" ? clip.title.slice(0, 80) : "Highlight Clip",
                  hook: typeof clip.hook === "string" ? clip.hook.slice(0, 140) : "",
                  reason: typeof clip.reason === "string" ? clip.reason.slice(0, 160) : ""
                };
              })
            : []
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "AI show notes request failed." },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({ error: "Unsupported Podcast AI Director mode." }, { status: 400 });
}
