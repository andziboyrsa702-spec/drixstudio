import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUserEditProject } from "@/lib/server-project-access";
import { validatePodcastRssMetadata } from "@/lib/podcast-pro-engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("podcast_episodes"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });

  const { data, error } = await supabase
    .from("podcast_episodes")
    .select("*")
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ episode: null, migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "Could not load episode metadata." }, { status: 500 });
  }
  return NextResponse.json({ episode: data ?? null, migrationPending: false }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor or owner access required." }, { status: 403 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 180) : "Untitled Episode";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 4000) : "";
  const author = typeof body.author === "string" ? body.author.trim().slice(0, 120) : "";
  const seasonNumber = Number.isInteger(Number(body.season_number)) && Number(body.season_number) > 0 ? Number(body.season_number) : null;
  const episodeNumber = Number.isInteger(Number(body.episode_number)) && Number(body.episode_number) > 0 ? Number(body.episode_number) : null;
  const explicit = body.explicit === true;
  const showNotes = typeof body.show_notes === "string" ? body.show_notes.slice(0, 16000) : "";
  const guests = Array.isArray(body.guests) ? body.guests.slice(0, 20) : [];
  const chapters = Array.isArray(body.chapters) ? body.chapters.slice(0, 60) : [];
  const quotes = Array.isArray(body.quotes) ? body.quotes.slice(0, 30) : [];
  const artworkAssetId = typeof body.artwork_asset_id === "string" && UUID.test(body.artwork_asset_id) ? body.artwork_asset_id : null;

  const rssCheck = validatePodcastRssMetadata({
    title,
    description,
    author,
    seasonNumber,
    episodeNumber,
    explicit,
    durationSec: typeof body.duration_sec === "number" ? body.duration_sec : undefined,
    hasArtwork: Boolean(artworkAssetId),
    hasAudioExport: body.has_audio_export === true,
    audioUrl: typeof body.audio_url === "string" ? body.audio_url : undefined,
  });

  const { data, error } = await supabase
    .from("podcast_episodes")
    .upsert(
      {
        project_id: projectId,
        title: title || "Untitled Episode",
        description,
        author,
        season_number: seasonNumber,
        episode_number: episodeNumber,
        explicit,
        show_notes: showNotes,
        guests,
        chapters,
        quotes,
        artwork_asset_id: artworkAssetId,
        rss_valid: rssCheck.valid,
        rss_issues: rssCheck.issues,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "project_id" }
    )
    .select("*")
    .single();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later.", rss: rssCheck }, { status: 503 });
    return NextResponse.json({ error: "Could not save episode metadata." }, { status: 500 });
  }
  return NextResponse.json({ episode: data, rss: rssCheck });
}
