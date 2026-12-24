import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { SlidesStudioClient } from "@/components/slides-studio-client";

export default async function SlidesPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Slides & Presentations"
      sectionSubtitle="50 multi-slide presentation decks across 12 editorial themes — edit live and export genuine Microsoft PowerPoint (.pptx) files"
    >
      <SlidesStudioClient />
    </StudioShell>
  );
}
