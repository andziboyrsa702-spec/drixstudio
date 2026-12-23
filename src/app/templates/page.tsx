import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { TemplatesClient } from "./templates-client";

export default async function TemplatesPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Design Studio"
      sectionSubtitle="Templates, video intros & outros, presentations, photos and 1,500+ vector elements"
    >
      <TemplatesClient />
    </StudioShell>
  );
}
