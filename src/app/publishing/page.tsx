import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { PublishingClient, type ReadyExportItem } from "./publishing-client";

export default async function PublishingPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: jobs }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id),
    supabase
      .from("render_jobs")
      .select("id, project_id, output_bucket, output_path, output_size_bytes, created_at")
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(30)
  ]);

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

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Publishing Centre"
      sectionSubtitle="Connect your social accounts in one click, prepare thumbnails, and publish directly"
    >
      <PublishingClient exportsList={exportsList} />
    </StudioShell>
  );
}
