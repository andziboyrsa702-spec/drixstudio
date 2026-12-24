import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { TemplatesClient } from "./templates-client";

export default async function TemplatesPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Design"
      sectionSubtitle="Choose what to create — presentations, YouTube intros & outros, posters, social posts and broadcast graphics"
    >
      <TemplatesClient />
    </StudioShell>
  );
}
