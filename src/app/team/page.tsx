import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";
import { TeamWorkspaceClient, type TeamProjectItem } from "./team-client";

export default async function TeamWorkspacePage() {
  const { supabase, user, displayName } = await requireStudioUser();
  const [{ data: projects }, { data: memberships }, { data: subscription }] = await Promise.all([
    supabase.from("projects").select("id, name, owner_id, updated_at").order("updated_at", { ascending: false }).limit(50),
    supabase.from("project_members").select("project_id, user_id, role").limit(500),
    supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
  ]);
  const projectList = projects ?? [];
  const memberList = memberships ?? [];
  const ids = [...new Set([...projectList.map(p => p.owner_id), ...memberList.map(m => m.user_id)])];
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, display_name, avatar_url").in("id", ids)
    : { data: [] };
  const profileList = profiles ?? [];
  const avatarPaths = profileList.map(p => p.avatar_url).filter((u): u is string => Boolean(u));
  const avatarSignedMap = new Map<string, string>();
  if (avatarPaths.length > 0) {
    const { data: batch } = await supabase.storage.from("user-avatars").createSignedUrls(avatarPaths, 3600);
    for (const entry of batch ?? []) {
      if (entry.path && entry.signedUrl) avatarSignedMap.set(entry.path, entry.signedUrl);
    }
  }
  const profileMap = new Map(
    profileList.map(profile => [
      profile.id,
      { ...profile, avatar_url: profile.avatar_url ? avatarSignedMap.get(profile.avatar_url) ?? null : null },
    ])
  );
  const items: TeamProjectItem[] = projectList.map(project => {
    const members = memberList
      .filter(m => m.project_id === project.id)
      .map(m => ({
        user_id: m.user_id,
        role: m.role as "owner" | "editor" | "viewer",
        display_name: profileMap.get(m.user_id)?.display_name ?? "",
        avatar_url: profileMap.get(m.user_id)?.avatar_url ?? null,
      }));
    if (!members.some(m => m.user_id === project.owner_id)) {
      const ownerProfile = profileMap.get(project.owner_id);
      members.unshift({
        user_id: project.owner_id,
        role: "owner",
        display_name: ownerProfile?.display_name ?? "Project owner",
        avatar_url: ownerProfile?.avatar_url ?? null,
      });
    }
    return { id: project.id, name: project.name, isOwner: project.owner_id === user.id, updated_at: project.updated_at, members };
  });

  const plan = getEntitlements(resolvePlanTier(subscription));
  const uniqueOwnedSeats = new Set([
    user.id,
    ...projectList.filter(p => p.owner_id === user.id).flatMap(p => memberList.filter(m => m.project_id === p.id).map(m => m.user_id)),
  ]).size;

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Team & Organisation"
      sectionSubtitle="Access governance, roles, assignments, approvals and accountable collaboration"
    >
      <div className="mx-auto max-w-[1440px] space-y-5">
        <TeamWorkspaceClient
          projects={items}
          currentUserEmail={user.email ?? ""}
          planName={plan.name}
          seatLimit={plan.limits.teamSeats}
          activeOwnedSeats={uniqueOwnedSeats}
        />
      </div>
    </StudioShell>
  );
}
