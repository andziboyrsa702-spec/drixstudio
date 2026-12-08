import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { TemplatesClient } from "./templates-client";

export default async function TemplatesPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Production Templates"
      sectionSubtitle="Launch pre-configured broadcast sequences or save your own reusable studio templates"
    >
      <TemplatesClient />
    </StudioShell>
  );
}
