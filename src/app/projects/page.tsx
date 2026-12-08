import Link from "next/link";
import { Upload } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ProjectsClient, type ProjectSummary } from "./projects-client";

type Props = { searchParams: Promise<{ error?: string; created?: string; new?: string }> };

export default async function ProjectsPage({ searchParams }: Props) {
  const { supabase, user, displayName } = await requireStudioUser();
  const [{ data: projects, error }, { data: mediaRows }, params] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, description, status, updated_at, created_at")
      .order("updated_at", { ascending: false }),
    supabase.from("media_assets").select("project_id"),
    searchParams
  ]);

  const counts = new Map<string, number>();
  for (const row of mediaRows ?? []) {
    counts.set(row.project_id, (counts.get(row.project_id) ?? 0) + 1);
  }

  const summaries: ProjectSummary[] = (projects ?? []).map(p => ({
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status as ProjectSummary["status"],
    updated_at: p.updated_at,
    created_at: p.created_at,
    mediaCount: counts.get(p.id) ?? 0
  }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Projects"
      actions={
        <Link
          href="/media"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2a2a2a] bg-[#161616] px-3 text-[12.5px] font-medium text-[#d4d4d4] hover:border-[#3d3d3d] hover:text-white"
        >
          <Upload className="h-3.5 w-3.5 text-[#8a8a8a]" />
          Import media
        </Link>
      }
    >
      <ProjectsClient
        projects={summaries}
        initialShowCreate={params.new === "1"}
        error={params.error || error?.message}
        created={params.created === "1"}
      />
    </StudioShell>
  );
}
