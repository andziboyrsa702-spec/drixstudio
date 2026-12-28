import Link from "next/link";
import { Upload } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ProjectsClient, NewProjectHeaderButton, type ProjectSummary } from "./projects-client";

type Props = { searchParams: Promise<{ error?: string; created?: string; new?: string }> };

export default async function ProjectsPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const [{ data: projects, error }, { data: mediaRows }, { data: preferenceRow }, params] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, description, status, updated_at, created_at")
      .order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("project_id, object_path, media_type, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle(),
    searchParams
  ]);

  const savedPrefs = preferenceRow?.preferences && typeof preferenceRow.preferences === "object" ? preferenceRow.preferences as Record<string, unknown> : {};
  const initialPreferences = {
    defaultResolution: ["1080p", "1440p", "4k"].includes(String(savedPrefs.defaultResolution)) ? String(savedPrefs.defaultResolution) : "1080p",
    defaultFps: [24, 30, 60].includes(Number(savedPrefs.defaultFps)) ? Number(savedPrefs.defaultFps) : 30,
    defaultAspect: ["16:9", "9:16", "4:5", "1:1"].includes(String(savedPrefs.defaultAspect)) ? String(savedPrefs.defaultAspect) : "16:9"
  };

  const counts = new Map<string, number>();
  const latestVisualByProject = new Map<string, { object_path: string; media_type: string }>();

  for (const row of mediaRows ?? []) {
    counts.set(row.project_id, (counts.get(row.project_id) ?? 0) + 1);
    if (
      !latestVisualByProject.has(row.project_id) &&
      (row.media_type === "video" || row.media_type === "image")
    ) {
      latestVisualByProject.set(row.project_id, {
        object_path: row.object_path,
        media_type: row.media_type
      });
    }
  }

  const thumbSignedMap = new Map<string, string>();
  const thumbPaths = Array.from(latestVisualByProject.values())
    .map(v => v.object_path)
    .filter((p): p is string => Boolean(p));
  if (thumbPaths.length > 0) {
    const { data: batch } = await supabase.storage.from("project-media").createSignedUrls(thumbPaths, 3600);
    for (const entry of batch ?? []) {
      if (entry.path && entry.signedUrl) thumbSignedMap.set(entry.path, entry.signedUrl);
    }
  }

  const summaries: ProjectSummary[] = (projects ?? []).map(p => {
    const visual = latestVisualByProject.get(p.id);
    const signedUrl = visual ? thumbSignedMap.get(visual.object_path) ?? null : null;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      status: p.status as ProjectSummary["status"],
      updated_at: p.updated_at,
      created_at: p.created_at,
      mediaCount: counts.get(p.id) ?? 0,
      thumbnailUrl: signedUrl,
      thumbnailType: signedUrl && visual ? (visual.media_type === "video" ? "video" : "image") : null
    };
  });

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Projects"
      sectionSubtitle="Manage productions, sequence specs, real media previews and version copies"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/media"
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-white/[0.15] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] transition hover:bg-white/[0.10]"
          >
            <Upload className="h-3.5 w-3.5 text-[#aea1a5]" />
            Import media
          </Link>
          <NewProjectHeaderButton />
        </div>
      }
    >
      <ProjectsClient
        projects={summaries}
        initialPreferences={initialPreferences}
        initialShowCreate={params.new === "1"}
        error={params.error || error?.message}
        created={params.created === "1"}
      />
    </StudioShell>
  );
}
