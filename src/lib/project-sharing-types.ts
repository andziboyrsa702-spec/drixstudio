export type ShareAccessType =
  | "restricted"
  | "workspace"
  | "anyone_with_link"
  | "client_review"
  | "public_preview";

export type SharePermission = "view" | "comment" | "review" | "edit";

export const SHARE_ACCESS_TYPES: ReadonlyArray<{ id: ShareAccessType; label: string; description: string }> = [
  { id: "restricted", label: "Restricted", description: "Only explicitly invited collaborators or named emails." },
  { id: "workspace", label: "Workspace members", description: "Authenticated members of this workspace." },
  { id: "anyone_with_link", label: "Anyone with the link", description: "Controlled link-based access with your chosen permission." },
  { id: "client_review", label: "Client review", description: "External review-only portal with feedback and approvals." },
  { id: "public_preview", label: "Public preview", description: "Read-only preview of approved content." },
];

export const SHARE_PERMISSIONS: ReadonlyArray<{ id: SharePermission; label: string }> = [
  { id: "view", label: "Can view" },
  { id: "comment", label: "Can comment" },
  { id: "review", label: "Can review & approve" },
  { id: "edit", label: "Can edit" },
];
