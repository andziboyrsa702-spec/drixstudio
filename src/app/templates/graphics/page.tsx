import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { GraphicsTemplateDesigner } from "./graphics-template-designer";

export default async function GraphicsTemplatesPage() {
  const { user, displayName } = await requireStudioUser();
  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Graphics Template Library"
      sectionSubtitle="Professional editable broadcast graphics, branded layouts and reusable visual templates"
    >
      <GraphicsTemplateDesigner />
    </StudioShell>
  );
}
