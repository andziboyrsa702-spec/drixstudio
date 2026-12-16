import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDrixAiConfiguration, runDrixAi, type DrixAiTask } from "@/lib/server/drix-ai";

const TASKS = new Set<DrixAiTask>([
  "assistant", "editpilot", "scene-understanding", "continuity",
  "emotionflow", "frame-dna", "multicam", "audio-assistant", "broadcast-assistant"
]);

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const config = getDrixAiConfiguration();
  return NextResponse.json({
    providers: {
      groq: { configured: config.groqConfigured, model: config.groqModel },
      gemini: { configured: config.geminiConfigured, model: config.geminiModel }
    },
    routing: "automatic",
    keysAreServerSide: true
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Valid JSON required." }, { status: 400 }); }

  const task = typeof body.task === "string" ? body.task as DrixAiTask : "assistant";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const context = typeof body.context === "string" ? body.context.trim() : "";
  const preferredProvider = body.provider === "groq" || body.provider === "gemini" ? body.provider : "auto";

  if (!TASKS.has(task)) return NextResponse.json({ error: "Unsupported DRIX STUDIO task." }, { status: 400 });
  if (!prompt || prompt.length > 12000 || context.length > 12000) {
    return NextResponse.json({ error: "Prompt is required and prompt/context must each be 12,000 characters or fewer." }, { status: 400 });
  }

  try {
    const result = await runDrixAi({ task, prompt, context, preferredProvider });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "DRIX STUDIO request failed."
    }, { status: 502 });
  }
}
