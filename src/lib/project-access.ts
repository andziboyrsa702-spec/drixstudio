export type ProjectAccessRole = "owner" | "editor" | "viewer";

export function resolveProjectAccessRole(
  userId: string,
  ownerId: string,
  membershipRole: string | null | undefined
): ProjectAccessRole | null {
  if (userId === ownerId) return "owner";
  if (membershipRole === "owner" || membershipRole === "editor" || membershipRole === "viewer") {
    return membershipRole;
  }
  return null;
}

export function canEditProject(role: ProjectAccessRole | null): boolean {
  return role === "owner" || role === "editor";
}
