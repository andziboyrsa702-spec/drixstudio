import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { DeliveryCentrePanel } from "@/components/publishing/delivery-centre-panel";

export default async function DeliveryPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: jobs }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id),
    supabase
      .from("render_jobs")
      .select("id, project_id, output_size_bytes, created_at")
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(50)
  ]);

  const projectMap = new Map((projects ?? []).map((p) => [p.id, p.name]));
  const exportsList = (jobs ?? [])
    .filter((j) => projectMap.has(j.project_id))
    .map((j) => ({
      id: j.id,
      projectId: j.project_id,
      projectName: projectMap.get(j.project_id) ?? "Master Export",
      sizeBytes: j.output_size_bytes
    }));

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Delivery Centre"
      sectionSubtitle="Package masters, manage expiring client portals, track downloads and record approvals"
    >
      <div className="mx-auto max-w-[1440px]">
        <DeliveryCentrePanel exportsList={exportsList} />
      </div>
    </StudioShell>
  );
}
