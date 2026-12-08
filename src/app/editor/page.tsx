import Link from "next/link";
import { redirect } from "next/navigation";
import { Film, Plus } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";

export default async function EditorIndexPage() {
  const { supabase, user, displayName } = await requireStudioUser();
  const { data: projects } = await supabase
    .from("projects")
    .select("id")
    .order("updated_at", { ascending: false })
    .limit(1);

  if (projects && projects.length > 0) {
    redirect(`/editor/${projects[0].id}`);
  }

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Video Editor"
    >
      <div className="mx-auto mt-14 max-w-md rounded-xl border border-[#222222] bg-[#121212] p-8 text-center">
        <Film className="mx-auto h-7 w-7 text-[#666666]" />
        <h2 className="mt-4 text-[16px] font-medium text-white">No project open</h2>
        <p className="mt-1.5 text-[13px] text-[#7a7a7a]">
          Create a project to import footage, edit on the timeline and export MP4 masters.
        </p>
        <Link
          href="/projects?new=1"
          className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-4 text-[13px] font-medium text-[#0a0a0a] hover:bg-white"
        >
          <Plus className="h-4 w-4" />
          New project
        </Link>
      </div>
    </StudioShell>
  );
}
