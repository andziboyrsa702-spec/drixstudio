import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { LiveStudioClient } from "./live-studio-client";

export default async function LiveStudioPage() {
  const { supabase, user, displayName } = await requireStudioUser();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name")
    .order("updated_at", { ascending: false })
    .limit(30);

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Live Studio"
    >
      <LiveStudioClient projects={projects ?? []} userId={user.id} />
    </StudioShell>
  );
}
