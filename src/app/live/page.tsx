import { notFound } from "next/navigation";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { getEffectiveEntitlementsForUser } from "@/lib/server/effective-entitlements";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage({searchParams}:{searchParams:Promise<{project?:string}>}) {
  const { supabase, user, displayName } = await requireStudioUser();

  const [projectsRes, ent] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name")
      .order("updated_at", { ascending: false })
      .limit(30),
    getEffectiveEntitlementsForUser(supabase, user.id),
  ]);

  const params=await searchParams;
  const matching=params.project?await supabase.from("projects").select("id,name").eq("id",params.project).maybeSingle():null;
  if(params.project&&!matching?.data)notFound();
  const projects=Array.from(new Map([...(matching?.data?[matching.data]:[]),...(projectsRes.data??[])].map(p=>[p.id,p])).values());
  const planTier = ent.tier;
  const maxLiveCameras = ent.entitlements.limits.maxLiveCameras;
  const maxRtmpDestinations = ent.entitlements.limits.maxRtmpDestinations;

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Live Studio"
    >
      <LiveStudioClient
        projects={projects}
        initialProjectId={matching?.data?.id}
        userId={user.id}
        planTier={planTier}
        isSubscribed={planTier !== "starter"}
        maxLiveCameras={maxLiveCameras}
        maxRtmpDestinations={maxRtmpDestinations}
      />
    </StudioShell>
  );
}
