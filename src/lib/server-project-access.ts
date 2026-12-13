import type { createClient } from "@/lib/supabase/server";
import { canEditProject, resolveProjectAccessRole } from "./project-access";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function canUserEditProject(
  supabase: ServerSupabaseClient,
  userId: string,
  projectId: string
): Promise<boolean> {
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, owner_id")
    .eq("id", projectId)
    .maybeSingle();
  if (projectError || !project) return false;
  if (project.owner_id === userId) return true;

  const { data: membership, error: membershipError } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) return false;

  return canEditProject(resolveProjectAccessRole(userId, project.owner_id, membership?.role));
}
