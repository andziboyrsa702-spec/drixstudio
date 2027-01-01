import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { PlanPageLock } from "@/components/plan-gate";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { DeliveryCentrePanel } from "@/components/publishing/delivery-centre-panel";

export default async function DeliveryPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const { tier, entitlements } = await getEffectiveEntitlementsForUser(supabase, user.id);
  if (!entitlements.capabilities.clientDeliveryPackages) {
    return (
      <StudioShell
        userEmail={user.email ?? ""}
        displayName={displayName}
        sectionTitle="Delivery Centre"
        sectionSubtitle="Package masters, manage expiring client portals, track downloads and record approvals"
      >
        <PlanPageLock
          featureName="Client Delivery Centre"
          description="Build versioned client delivery packages with expiring download portals, companion assets, download tracking and formal client sign-off workflows."
          requiredTier="professional"
          currentTier={tier}
          highlights={[
            "Multi-asset master delivery packages",
            "Expiring client portals & revocation controls",
            "Download & view audit tracking",
            "Versioned client approval history",
          ]}
        />
      </StudioShell>
    );
  }

  const [{ data: projects }, { data: jobs }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id),
    supabase
      .from("render_jobs")
      .select("id, project_id, output_size_bytes, created_at").neq("job_type","proxy")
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
