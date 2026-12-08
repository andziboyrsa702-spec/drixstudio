import { Activity, Shield } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { formatRelativeDate } from "@/lib/timecode";
import { TeamWorkspaceClient, type TeamProjectItem } from "./team-client";

export default async function TeamWorkspacePage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: memberships }, { data: recentJobs }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, owner_id, status, updated_at")
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase.from("project_members").select("project_id, user_id, role, created_at").limit(100),
    supabase
      .from("render_jobs")
      .select("id, project_id, status, created_at")
      .order("created_at", { ascending: false })
      .limit(10)
  ]);

  const projectList = projects ?? [];
  const memberList = memberships ?? [];
  const projectMap = new Map(projectList.map(p => [p.id, p.name]));

  const items: TeamProjectItem[] = projectList.map(p => ({
    id: p.id,
    name: p.name,
    isOwner: p.owner_id === user.id,
    updated_at: p.updated_at,
    members: memberList
      .filter(m => m.project_id === p.id)
      .map(m => ({ user_id: m.user_id, role: m.role as "owner" | "editor" | "viewer" }))
  }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Team Workspace"
    >
      <div className="mx-auto max-w-[1380px] space-y-6">
        <TeamWorkspaceClient projects={items} currentUserEmail={user.email ?? ""} />

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#1f1f1f] pb-2.5">
              <Shield className="h-4 w-4 text-[#a1a1a1]" />
              <h2 className="text-[13.5px] font-medium text-white">Role permissions</h2>
            </div>
            <div className="space-y-2 text-[12px] text-[#8a8a8a]">
              <div>
                <strong className="text-white">Owner</strong> — Full project administration, member
                permissions, media deletion, timeline edits and exports.
              </div>
              <div>
                <strong className="text-white">Editor</strong> — Upload/replace media, edit
                timelines, save versions and queue FFmpeg exports.
              </div>
              <div>
                <strong className="text-white">Viewer</strong> — Read-only review access to project
                media, timeline state and exported masters.
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#222222] bg-[#121212] p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#1f1f1f] pb-2.5">
              <Activity className="h-4 w-4 text-[#a1a1a1]" />
              <h2 className="text-[13.5px] font-medium text-white">Recent pipeline activity</h2>
            </div>
            {recentJobs && recentJobs.length > 0 ? (
              <div className="space-y-2">
                {recentJobs.map(job => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between rounded border border-[#202020] bg-[#161616] px-3 py-2 text-[12px]"
                  >
                    <span className="truncate text-[#dedede]">
                      Export · {projectMap.get(job.project_id) ?? "Project"}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#8a8a8a]">
                      {job.status} · {formatRelativeDate(job.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#7a7a7a]">No render activity recorded yet.</p>
            )}
          </section>
        </div>
      </div>
    </StudioShell>
  );
}
