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

  const ownedJobs = (jobs ?? []).filter(job => projectMap.has(job.project_id));
  const pathsByBucket = new Map<string, string[]>();
  for (const job of ownedJobs) {
    if (!job.output_path) continue;
    const list = pathsByBucket.get(job.output_bucket) ?? [];
    list.push(job.output_path);
    pathsByBucket.set(job.output_bucket, list);
  }
  const signedByBucketPath = new Map<string, string>();
  await Promise.all(
    Array.from(pathsByBucket.entries()).map(async ([bucket, paths]) => {
      const { data: batch } = await supabase.storage.from(bucket).createSignedUrls(paths, 3600);
      for (const entry of batch ?? []) {
        if (entry.path && entry.signedUrl) signedByBucketPath.set(`${bucket}:${entry.path}`, entry.signedUrl);
      }
    })
  );

  const exportsList: ReadyExportItem[] = ownedJobs.map(job => ({
    id: job.id,
    projectId: job.project_id,
    projectName: projectMap.get(job.project_id) ?? "Exported Production",
    sizeBytes: job.output_size_bytes,
    createdAt: job.created_at,
    downloadUrl: job.output_path ? signedByBucketPath.get(`${job.output_bucket}:${job.output_path}`) ?? null : null
  }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Publishing & Delivery"
      sectionSubtitle="Publish, schedule, prepare thumbnails, deliver client packages and track verified performance"
    >
      <PublishingClient exportsList={exportsList} />
    </StudioShell>
  );
}
