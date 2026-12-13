import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { PublishingClient, type ReadyExportItem } from "./publishing-client";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

export default async function PublishingPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: jobs }, { data: subscription }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id),
    supabase
      .from("render_jobs")
      .select("id, project_id, output_bucket, output_path, output_size_bytes, created_at")
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle()
  ]);
  const directPublishingAllowed = getEntitlements(resolvePlanTier(subscription)).capabilities.directPublishing;

  const projectMap = new Map((projects ?? []).map(p => [p.id, p.name]));

  const exportsList: ReadyExportItem[] = await Promise.all(
    (jobs ?? []).filter(job => projectMap.has(job.project_id)).map(async job => {
      let downloadUrl: string | null = null;
      if (job.output_path) {
        const { data } = await supabase.storage
          .from(job.output_bucket)
          .createSignedUrl(job.output_path, 3600);
        downloadUrl = data?.signedUrl ?? null;
      }
      return {
        id: job.id,
        projectId: job.project_id,
        projectName: projectMap.get(job.project_id) ?? "Exported Production",
        sizeBytes: job.output_size_bytes,
        createdAt: job.created_at,
        downloadUrl
      };
    })
  );

  const platforms = [
    {
      id: "youtube",
      name: "YouTube",
      configured: Boolean(directPublishingAllowed && process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)),
      planAllowed: directPublishingAllowed,
      requiredEnv: directPublishingAllowed ? "YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / PUBLISHING_TOKEN_ENCRYPTION_KEY / SUPABASE_SECRET_KEY" : "Upgrade to Creator or above for direct publishing.",
      uploadUrl: "https://studio.youtube.com/",
      formatNotes: "16:9 1080p/4K H.264 MP4 or 9:16 Shorts (≤ 3 min)."
    },
    {
      id: "tiktok",
      name: "TikTok",
      configured: false,
      planAllowed: false,
      requiredEnv: "Direct API publishing is not enabled yet; use manual upload.",
      uploadUrl: "https://www.tiktok.com/creator-center/upload",
      formatNotes: "9:16 Vertical 1080×1920 H.264 MP4, AAC 48 kHz."
    },
    {
      id: "instagram",
      name: "Instagram Reels",
      configured: false,
      planAllowed: false,
      requiredEnv: "Direct API publishing is not enabled yet; use manual upload.",
      uploadUrl: "https://business.facebook.com/latest/home",
      formatNotes: "9:16 Reels or 4:5 Feed Portrait MP4, 30/60 fps."
    },
    {
      id: "facebook",
      name: "Facebook Video",
      configured: false,
      planAllowed: false,
      requiredEnv: "META_APP_ID / META_APP_SECRET",
      uploadUrl: "https://business.facebook.com/latest/home",
      formatNotes: "16:9 Landscape or 1:1 Square H.264 MP4."
    }
  ];

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Publishing Centre"
      sectionSubtitle="Validated MP4 deliverables, platform OAuth readiness and release metadata kits"
    >
      <PublishingClient exportsList={exportsList} platforms={platforms} />
    </StudioShell>
  );
}
