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
      sectionSubtitle="Create a production project to launch the non-linear editing workstation"
    >
      <div className="mx-auto mt-12 max-w-lg rounded-[4px] border border-[#222730] bg-[#111317] p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#2b313d] bg-[#16191f] text-[#e0a130]">
          <Film className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold text-[#eceef2]">
          No project selected for editing
        </h2>
        <p className="mt-1.5 text-[12.5px] text-[#8d96a5]">
          Create your first project to upload footage, arrange clips on the multi-track timeline and
          export MP4 masters.
        </p>
        <Link
          href="/projects?new=1"
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-4 text-[12.5px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
        >
          <Plus className="h-4 w-4" />
          Create Project
        </Link>
      </div>
    </StudioShell>
  );
}
