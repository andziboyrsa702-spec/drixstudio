import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { DocsCentreClient } from "./docs-centre-client";

export default async function DocsPage() {
  const { user, displayName } = await requireStudioUser();
  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Documentation Centre"
      sectionSubtitle="User manuals, capability register, troubleshooting base, release notes and live status"
    >
      <DocsCentreClient />
    </StudioShell>
  );
}
