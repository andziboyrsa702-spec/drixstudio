import Link from "next/link";
import { Activity, Shield, Users } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { formatRelativeDate } from "@/lib/timecode";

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

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Team Workspace"
      sectionSubtitle="Role-based project ownership, member permissions and live workspace activity"
    >
      <div className="mx-auto max-w-[1440px] space-y-5">
        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          {/* Role & Project Access Matrix */}
          <section className="rounded-[4px] border border-[#222730] bg-[#111317]">
            <div className="flex items-center justify-between border-b border-[#222730] px-4 py-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#e0a130]" />
                <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
                  Project Access & Roles ({projectList.length})
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[#4ad0a0]">RLS ENFORCED</span>
            </div>

            {projectList.length > 0 ? (
              <div className="divide-y divide-[#1d2129]">
                {projectList.map(project => {
                  const isOwner = project.owner_id === user.id;
                  const collaborators = memberList.filter(m => m.project_id === project.id);
                  return (
                    <div
                      key={project.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div>
                        <Link
                          href={`/editor/${project.id}`}
                          className="text-[13px] font-medium text-[#eceef2] hover:text-[#f0b94e]"
                        >
                          {project.name}
                        </Link>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#767f90]">
                          {collaborators.length + 1} authorised seat
                          {collaborators.length === 0 ? "" : "s"} · Updated{" "}
                          {formatRelativeDate(project.updated_at)}
                        </div>
                      </div>
                      <span
                        className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          isOwner
                            ? "border-[#5e4823] bg-[#241d11] text-[#f0b94e]"
                            : "border-[#2c323e] bg-[#16191e] text-[#9aa2b1]"
                        }`}
                      >
                        {isOwner ? "OWNER" : "MEMBER"}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-[12px] text-[#7c8494]">
                No projects in this workspace yet.
              </div>
            )}
          </section>

          {/* Right: Security Roles + Activity Log */}
          <div className="space-y-5">
            <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#222730] pb-2.5">
                <Shield className="h-4 w-4 text-[#3fc194]" />
                <h2 className="text-[13px] font-semibold text-[#eceef2]">Permission Matrix</h2>
              </div>
              <div className="space-y-2 text-[12px]">
                <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3">
                  <div className="font-mono text-[10.5px] font-semibold text-[#f0b94e]">OWNER</div>
                  <p className="mt-0.5 text-[11.5px] text-[#8d96a5]">
                    Full control over project settings, membership, media deletion, timeline edits
                    and render jobs.
                  </p>
                </div>
                <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3">
                  <div className="font-mono text-[10.5px] font-semibold text-[#5e96cc]">EDITOR</div>
                  <p className="mt-0.5 text-[11.5px] text-[#8d96a5]">
                    Upload media, edit timelines, save edit sessions and enqueue FFmpeg exports.
                  </p>
                </div>
                <div className="rounded-[3px] border border-[#222730] bg-[#14171c] p-3">
                  <div className="font-mono text-[10.5px] font-semibold text-[#9aa2b1]">VIEWER</div>
                  <p className="mt-0.5 text-[11.5px] text-[#8d96a5]">
                    Read-only review access to project media, timeline state and completed exports.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#222730] pb-2.5">
                <Activity className="h-4 w-4 text-[#e0a130]" />
                <h2 className="text-[13px] font-semibold text-[#eceef2]">Recent Pipeline Activity</h2>
              </div>
              {recentJobs && recentJobs.length > 0 ? (
                <div className="space-y-2">
                  {recentJobs.map(job => (
                    <div
                      key={job.id}
                      className="flex items-center justify-between rounded-[2px] border border-[#1f242e] bg-[#14171c] px-3 py-2 text-[11.5px]"
                    >
                      <span className="truncate text-[#dce0e8]">
                        Export · {projectMap.get(job.project_id) ?? "Project"}
                      </span>
                      <span className="font-mono text-[10px] text-[#8d96a5]">
                        {job.status.toUpperCase()} · {formatRelativeDate(job.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] text-[#7c8494]">
                  No render activity recorded yet.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
