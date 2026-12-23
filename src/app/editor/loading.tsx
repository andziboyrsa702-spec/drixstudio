import { StudioPageSkeleton } from "@/components/studio-page-skeleton";
export default function Loading() {
  return <StudioPageSkeleton hasSidebar={false} label="Opening Video Editor" detail="Preparing timeline, monitor and media pool" />;
}
