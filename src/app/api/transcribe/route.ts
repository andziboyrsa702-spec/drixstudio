import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";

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
    .select("id, project_id, object_path, original_filename, mime_type")
    .eq("id", assetId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (assetError || !asset) {
    return NextResponse.json({ error: "Media asset not found or access denied." }, { status: 404 });
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from("project-media")
    .createSignedUrl(asset.object_path, 300);
  if (signErr || !signed?.signedUrl) {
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transcription request failed." },
      { status: 500 }
    );
  }
}
