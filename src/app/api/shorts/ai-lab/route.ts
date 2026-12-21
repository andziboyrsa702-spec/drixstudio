import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runDrixAi } from "@/lib/server/drix-ai";

export const maxDuration = 60;

function parseJsonSafe<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    const s = raw.indexOf("{");
    const e = raw.lastIndexOf("}");
    if (s >= 0 && e > s) {
      try {
        return JSON.parse(raw.slice(s, e + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const mode = typeof body.mode === "string" ? body.mode : "";

  // 1. AI Hook Lab — proposes 3 viral cold-open re-cut hooks + critiques
  if (mode === "hook-lab") {
    const clipTitle = typeof body.title === "string" ? body.title.slice(0, 120) : "Short Clip";
    const clipStart = Number(body.clipStart) || 0;
    const clipEnd = Number(body.clipEnd) || 30;
    const captions = Array.isArray(body.captions) ? body.captions : [];
    const transcriptText = captions
      .slice(0, 80)
      .map(c => {
        const rec = c as Record<string, unknown>;
        return `[${Number(rec.start ?? 0).toFixed(1)}s-${Number(rec.end ?? 0).toFixed(1)}s] ${String(rec.text ?? "")}`;
      })
      .join("\n")
      .slice(0, 8000);

    if (transcriptText.length < 10) {
      return NextResponse.json(
        { error: "Run Auto-Detect Highlights first so the clip has transcript lines for Hook Lab." },
        { status: 400 }
      );
    }

    const prompt = [
      `You are a world-class viral short-form video strategist analyzing clip "${clipTitle}" (duration ${(clipEnd - clipStart).toFixed(1)}s).`,
      `Suggest 3 scroll-stopping COLD-OPEN HOOK variants by pulling the most intriguing 2.0-4.2s line from the transcript below to flash at 0:00 before the full clip starts.`,
      `Return STRICT JSON ONLY:`,
      `{"hooks":[{"headline":"Max 9 words punchy headline","sourceOffsetStart":0,"sourceOffsetEnd":3.2,"score":92,"why":"1 short sentence why it stops scrolling"}]}`,
      `Rules: sourceOffsetStart and sourceOffsetEnd MUST be relative to the clip (0 to ${(clipEnd - clipStart).toFixed(1)}).`
    ].join("\n");

    try {
      const res = await runDrixAi({ task: "emotionflow", prompt, context: transcriptText, preferredProvider: "auto" });
      const parsed = parseJsonSafe<{ hooks?: Array<Record<string, unknown>> }>(res.text);
      const dur = Math.max(2, clipEnd - clipStart);
      const hooks = (Array.isArray(parsed?.hooks) ? parsed.hooks : []).slice(0, 3).map((h, i) => {
        const s = Math.max(0, Math.min(dur - 1.5, Number(h.sourceOffsetStart) || 0));
        const e = Math.max(s + 1.5, Math.min(dur, Number(h.sourceOffsetEnd) || s + 3));
        return {
          id: `hook-${i}`,
          headline: typeof h.headline === "string" ? h.headline.slice(0, 90) : `Hook Variant ${i + 1}`,
          sourceStart: Number((clipStart + s).toFixed(2)),
          sourceEnd: Number((clipStart + e).toFixed(2)),
          score: Math.max(40, Math.min(100, Math.round(Number(h.score) || 82))),
          why: typeof h.why === "string" ? h.why.slice(0, 160) : "High curiosity opening"
        };
      });
      return NextResponse.json({ provider: res.provider, model: res.model, hooks });
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Hook Lab failed." }, { status: 502 });
    }
  }

  // 2. Multi-Language Instant Translation Pack (localized hook, captions & hashtags)
  if (mode === "translate-pack") {
    const language = typeof body.language === "string" ? body.language.slice(0, 32) : "Spanish";
    const hook = typeof body.hook === "string" ? body.hook.slice(0, 180) : "";
    const captions = (Array.isArray(body.captions) ? body.captions : []).slice(0, 80) as Array<{
      id?: string;
      start: number;
      end: number;
      speaker?: string;
      text: string;
    }>;

    if (captions.length === 0 && !hook) {
      return NextResponse.json({ error: "No hook or captions to translate." }, { status: 400 });
    }

    const payload = JSON.stringify({
      hook,
      lines: captions.map((c, idx) => ({ idx, text: c.text }))
    });

    const prompt = [
      `Translate the following short-form video hook and caption lines naturally into ${language} for social media (punchy, native phrasing, NOT robotic).`,
      `Return STRICT JSON ONLY:`,
      `{"hook":"translated hook","lines":[{"idx":0,"text":"translated line"}],"hashtags":["#tag1","#tag2","#tag3"]}`
    ].join("\n");

    try {
      const res = await runDrixAi({ task: "assistant", prompt, context: payload, preferredProvider: "auto" });
      const parsed = parseJsonSafe<{
        hook?: string;
        lines?: Array<{ idx?: number; text?: string }>;
        hashtags?: string[];
      }>(res.text);
      if (!parsed) throw new Error("AI returned invalid translation JSON.");

      const translatedMap = new Map<number, string>();
      for (const line of parsed.lines ?? []) {
        if (typeof line.idx === "number" && typeof line.text === "string") {
          translatedMap.set(line.idx, line.text.trim());
        }
      }

      const translatedCaptions = captions.map((c, idx) => ({
        id: c.id || `tr-${idx}`,
        start: c.start,
        end: c.end,
        speaker: c.speaker || "",
        text: translatedMap.get(idx) || c.text
      }));

      return NextResponse.json({
        provider: res.provider,
        model: res.model,
        language,
        hook: typeof parsed.hook === "string" && parsed.hook.trim() ? parsed.hook.trim() : hook,
        captions: translatedCaptions,
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 6).map(String) : []
      });
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Translation failed." }, { status: 502 });
    }
  }

  // 3. AI Best Cover Thumbnail Picker (Gemini Vision selects sharpest, highest-expression frame)
  if (mode === "pick-thumbnail") {
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;
    if (!key) {
      return NextResponse.json({ error: "Gemini Vision not configured (missing GEMINI_API_KEY)." }, { status: 503 });
    }
    const rawFrames = Array.isArray(body.frames) ? body.frames : [];
    const parts: Array<Record<string, unknown>> = [];
    rawFrames.slice(0, 4).forEach((item, idx) => {
      const rec = item as Record<string, unknown>;
      const dataUrl = typeof rec.imageDataUrl === "string" ? rec.imageDataUrl : "";
      const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!m) return;
      parts.push({ text: `FRAME index=${idx} timeSec=${Number(rec.timeSec || 0).toFixed(2)}` });
      parts.push({ inlineData: { mimeType: m[1] === "image/jpg" ? "image/jpeg" : m[1], data: m[2] } });
    });
    if (parts.length === 0) return NextResponse.json({ error: "No valid frame snapshots provided." }, { status: 400 });

    const titleHint = typeof body.title === "string" ? body.title.slice(0, 100) : "";
    parts.push({
      text: [
        "Pick the SINGLE best viral vertical cover thumbnail frame (sharp focus, eyes open, strong facial expression, zero blur/blink).",
        titleHint ? `Topic: ${titleHint}` : "",
        'Return STRICT JSON ONLY: {"bestFrameIndex":0,"headline":"3-4 WORD PUNCHY COVER TEXT","reason":"short reason"}'
      ].filter(Boolean).join("\n")
    });

    const models = Array.from(new Set([process.env.GEMINI_VISION_MODEL?.trim(), process.env.GEMINI_MODEL?.trim(), "gemini-3.5-flash-lite", "gemini-3.8-flash"].filter((m): m is string => Boolean(m))));
    for (const model of models) {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.15, maxOutputTokens: 512, responseMimeType: "application/json" }
        }),
        signal: AbortSignal.timeout(30_000)
      });
      if (resp.ok) {
        const data = (await resp.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") ?? "{}";
        const parsed = parseJsonSafe<{ bestFrameIndex?: number; headline?: string; reason?: string }>(text);
        return NextResponse.json({
          model,
          bestFrameIndex: Math.max(0, Math.min(rawFrames.length - 1, Math.round(Number(parsed?.bestFrameIndex) || 0))),
          headline: typeof parsed?.headline === "string" ? parsed.headline.slice(0, 36).toUpperCase() : "WATCH THIS",
          reason: typeof parsed?.reason === "string" ? parsed.reason.slice(0, 140) : "Strongest visual frame"
        });
      }
      if (resp.status !== 404) break;
    }
    return NextResponse.json({ error: "Gemini Vision could not rank thumbnail frames." }, { status: 502 });
  }

  return NextResponse.json({ error: "Unsupported AI Lab mode." }, { status: 400 });
}
