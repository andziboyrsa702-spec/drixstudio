import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import { runDrixAi } from "@/lib/server/drix-ai";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "directPublishing", "Publishing Metadata Preparation");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const projectName = typeof body.projectName === "string" ? body.projectName.trim().slice(0, 120) : "Untitled Production";
  const summary = typeof body.summary === "string" ? body.summary.trim().slice(0, 1500) : "";
  const platform = typeof body.platform === "string" ? body.platform.slice(0, 32) : "youtube";

  // Pull active brand tone & voice rules silently for native consistency
  const { data: brandRow } = await supabase
    .from("brand_kits")
    .select("name, identity_data")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const identity = (brandRow?.identity_data ?? {}) as Record<string, unknown>;
  const voice = (identity.voice ?? {}) as Record<string, unknown>;
  const tone = typeof voice.tone === "string" ? voice.tone : "Confident, clear, concise";
  const avoid = typeof voice.avoid === "string" ? voice.avoid : "";

  try {
    const prompt = [
      `Prepare release metadata for a ${platform} publication.`,
      `Project: ${projectName}`,
      summary ? `Context: ${summary}` : "",
      `Brand tone: ${tone}`,
      avoid ? `Avoid these phrases: ${avoid}` : "",
      'Return STRICT JSON ONLY: {"title":"...","description":"...","hashtags":"#tag1 #tag2","chapters":"00:00 Intro\\n01:00 Main Topic","category":"Entertainment","thumbnailConcept":"short visual composition note"}'
    ]
      .filter(Boolean)
      .join("\n");

    const res = await runDrixAi({ task: "broadcast-assistant", prompt });
    const cleaned = res.text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned) as Record<string, string>;
    return NextResponse.json(
      {
        suggestion: {
          title: String(parsed.title ?? projectName).slice(0, 100),
          description: String(parsed.description ?? "").slice(0, 4500),
          hashtags: String(parsed.hashtags ?? "#production #release").slice(0, 300),
          chapters: String(parsed.chapters ?? "").slice(0, 1000),
          category: String(parsed.category ?? "Entertainment").slice(0, 60),
          thumbnailConcept: String(parsed.thumbnailConcept ?? "").slice(0, 240)
        }
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    // Graceful deterministic fallback — never exposes model errors or fails abruptly
    const slugTag = projectName.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "release";
    return NextResponse.json(
      {
        suggestion: {
          title: projectName.slice(0, 100),
          description: summary || `${projectName} — mastered and prepared for release inside DRIX Studio.`,
          hashtags: `#${slugTag} #production #broadcast`,
          chapters: "00:00 Opening\n00:30 Main Feature\n02:00 Closing Notes",
          category: "Entertainment",
          thumbnailConcept: "Use a high-contrast keyframe with a concise 3–5 word headline placed on the left third."
        },
        fallback: true
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
