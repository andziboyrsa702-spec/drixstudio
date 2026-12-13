import { StudioShell } from "@/components/studio-shell";
import { requireStudioUser } from "@/lib/studio-data";
import { SoundDesignLab } from "./sound-design-lab";

export default async function SoundDesignLabPage() {
  const { user, displayName } = await requireStudioUser();
  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="DRIX Sound Design Lab"
      sectionSubtitle="Polyphonic synthesis, modulation, sound shaping and audio-reactive visual production"
    >
      <SoundDesignLab />
    </StudioShell>
  );
}
