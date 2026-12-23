import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchYouTubeVideoStats } from "@/lib/server/publishing-providers";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: jobs, error } = await supabase
    .from("publishing_jobs")
    .select("id, platform, provider_post_id, published_url, published_at, metadata, status")
    .eq("owner_id", user.id)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ items: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const ytIds = (jobs ?? [])
    .filter((j) => j.platform === "youtube" && typeof j.provider_post_id === "string")
    .map((j) => j.provider_post_id as string);

  let ytStats = new Map<string, { views: number; likes: number; comments: number }>();
  if (ytIds.length > 0) {
    try {
      ytStats = await fetchYouTubeVideoStats(user.id, ytIds);
    } catch {
      /* Leave metrics null honestly if YouTube session expired */
    }
  }

  const items = (jobs ?? []).map((j) => {
    const meta = (j.metadata ?? {}) as Record<string, unknown>;
    const st = j.platform === "youtube" && j.provider_post_id ? ytStats.get(j.provider_post_id) : undefined;
    return {
      jobId: j.id,
      platform: j.platform,
      title: String(meta.title ?? "Untitled Release"),
      status: j.status,
      publishedAt: j.published_at,
      publishedUrl: j.published_url,
      views: st?.views ?? null,
      likes: st?.likes ?? null,
      comments: st?.comments ?? null,
      metricsAvailable: Boolean(st)
    };
  });

  return NextResponse.json({ items, tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}
