import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { VideoSequencesStudio } from "@/components/video-sequences-studio";

export default async function VideosPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Video Intros & Outros"
      sectionSubtitle="30 distinct animated intro and outro video sequences with synchronized stereo sound and direct HD video export"
    >
      <VideoSequencesStudio />
    </StudioShell>
  );
}
