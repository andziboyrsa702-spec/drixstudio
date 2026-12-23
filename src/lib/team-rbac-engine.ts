// Pure RBAC & organisation collaboration engine for DRIX STUDIO Team Management.

export type WorkspaceRoleId =
  | "owner"
  | "admin"
  | "producer"
  | "creative_director"
  | "editor"
  | "audio_engineer"
  | "publisher"
  | "reviewer"
  | "client"
  | "viewer";

export type WorkspacePermission =
  | "workspace.manage"
  | "team.manage_members"
  | "team.manage_roles"
  | "project.create"
  | "project.delete"
  | "project.assign"
  | "media.upload"
  | "brand.manage"
  | "publishing.publish"
  | "integrations.manage"
  | "review.approve"
  | "billing.manage"
  | "audit.view"
  | "client.deliverables_only";

export const ALL_PERMISSIONS: ReadonlyArray<{
  id: WorkspacePermission;
  label: string;
  group: string;
  description: string;
}> = [
  { id: "workspace.manage", label: "Manage workspace", group: "Governance", description: "Edit workspace settings and policy defaults." },
  { id: "team.manage_members", label: "Manage members", group: "Governance", description: "Invite, update roles and remove workspace members." },
  { id: "team.manage_roles", label: "Manage custom roles", group: "Governance", description: "Create and modify custom permission sets." },
  { id: "audit.view", label: "View audit trail", group: "Governance", description: "Inspect immutable workspace and security events." },
  { id: "billing.manage", label: "Manage billing", group: "Finance", description: "View invoices, tax profile and manage subscription." },
  { id: "project.create", label: "Create projects", group: "Production", description: "Start new video, audio, podcast and shorts projects." },
  { id: "project.delete", label: "Delete projects", group: "Production", description: "Permanently remove projects from the workspace." },
  { id: "project.assign", label: "Assign tasks", group: "Production", description: "Assign owners, deadlines and priorities." },
  { id: "media.upload", label: "Upload & edit media", group: "Production", description: "Upload source media and modify timelines." },
  { id: "brand.manage", label: "Manage brand library", group: "Creative", description: "Edit logos, tokens, palettes and brand guidelines." },
  { id: "review.approve", label: "Approve deliverables", group: "Creative", description: "Sign off production, creative and publishing stages." },
  { id: "publishing.publish", label: "Publish & deliver", group: "Distribution", description: "Publish to connected platforms and share delivery links." },
  { id: "integrations.manage", label: "Manage integrations", group: "Distribution", description: "Connect or disconnect external platform accounts." },
  { id: "client.deliverables_only", label: "Client portal scope", group: "External", description: "Restrict access strictly to assigned client deliverables." },
];

export const PERMISSION_SET = new Set<string>(ALL_PERMISSIONS.map(p => p.id));

export type RoleDefinition = {
  id: WorkspaceRoleId;
  label: string;
  description: string;
  rank: number;
  defaultPermissions: WorkspacePermission[];
};

export const WORKSPACE_ROLES: Record<WorkspaceRoleId, RoleDefinition> = {
  owner: {
    id: "owner",
    label: "Owner",
    description: "Full administrative, billing and destructive control across the workspace.",
    rank: 100,
    defaultPermissions: [
      "workspace.manage", "team.manage_members", "team.manage_roles", "project.create",
      "project.delete", "project.assign", "media.upload", "brand.manage",
      "publishing.publish", "integrations.manage", "review.approve", "billing.manage", "audit.view",
    ],
  },
  admin: {
    id: "admin",
    label: "Administrator",
    description: "Manages members, roles, workspace policies, projects and integrations.",
    rank: 90,
    defaultPermissions: [
      "workspace.manage", "team.manage_members", "team.manage_roles", "project.create",
      "project.delete", "project.assign", "media.upload", "brand.manage",
      "publishing.publish", "integrations.manage", "review.approve", "audit.view",
    ],
  },
  producer: {
    id: "producer",
    label: "Producer",
    description: "Coordinates projects, team assignments, schedules and production approvals.",
    rank: 75,
    defaultPermissions: ["project.create", "project.assign", "media.upload", "publishing.publish", "review.approve", "audit.view"],
  },
  creative_director: {
    id: "creative_director",
    label: "Creative Director",
    description: "Owns brand standards, creative direction and final creative sign-offs.",
    rank: 70,
    defaultPermissions: ["project.assign", "brand.manage", "review.approve"],
  },
  editor: {
    id: "editor",
    label: "Editor",
    description: "Uploads media, builds timelines and exports production deliverables.",
    rank: 50,
    defaultPermissions: ["project.create", "media.upload"],
  },
  audio_engineer: {
    id: "audio_engineer",
    label: "Audio Engineer",
    description: "Handles multitrack mixing, mastering and podcast audio workflows.",
    rank: 50,
    defaultPermissions: ["media.upload"],
  },
  publisher: {
    id: "publisher",
    label: "Publisher",
    description: "Prepares metadata, schedules releases and distributes approved exports.",
    rank: 45,
    defaultPermissions: ["publishing.publish"],
  },
  reviewer: {
    id: "reviewer",
    label: "Reviewer",
    description: "Leaves timecoded notes and approves assigned creative review stages.",
    rank: 30,
    defaultPermissions: ["review.approve"],
  },
  client: {
    id: "client",
    label: "Client",
    description: "External collaborator scoped strictly to assigned deliverables and approvals.",
    rank: 15,
    defaultPermissions: ["client.deliverables_only"],
  },
  viewer: {
    id: "viewer",
    label: "Viewer",
    description: "Read-only access to assigned projects without editing permissions.",
    rank: 10,
    defaultPermissions: [],
  },
};

export const WORKSPACE_ROLE_LIST: RoleDefinition[] = Object.values(WORKSPACE_ROLES).sort((a, b) => b.rank - a.rank);

export function isWorkspaceRoleId(value: unknown): value is WorkspaceRoleId {
  return typeof value === "string" && Object.hasOwn(WORKSPACE_ROLES, value);
}

export function sanitizePermissions(input: unknown): WorkspacePermission[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<WorkspacePermission>();
  for (const item of input) {
    if (typeof item === "string" && PERMISSION_SET.has(item)) {
      seen.add(item as WorkspacePermission);
    }
  }
  return Array.from(seen);
}

export function resolveEffectivePermissions(
  role: WorkspaceRoleId,
  customRolePermissions?: WorkspacePermission[] | null
): WorkspacePermission[] {
  const base = WORKSPACE_ROLES[role]?.defaultPermissions ?? [];
  if (!customRolePermissions || role === "owner") return [...base];
  const merged = new Set<WorkspacePermission>(customRolePermissions);
  // Prevent external clients from losing deliverable scoping via custom role drift
  if (role === "client") {
    merged.add("client.deliverables_only");
    merged.delete("workspace.manage");
    merged.delete("team.manage_members");
    merged.delete("team.manage_roles");
    merged.delete("billing.manage");
    merged.delete("project.delete");
  }
  return sanitizePermissions(Array.from(merged));
}

export function hasWorkspacePermission(
  role: WorkspaceRoleId,
  permission: WorkspacePermission,
  customRolePermissions?: WorkspacePermission[] | null
): boolean {
  return resolveEffectivePermissions(role, customRolePermissions).includes(permission);
}

export function canAssignRole(actorRole: WorkspaceRoleId, targetRole: WorkspaceRoleId): boolean {
  if (actorRole === "owner") return targetRole !== "owner";
  if (actorRole === "admin") return WORKSPACE_ROLES[targetRole].rank < WORKSPACE_ROLES.admin.rank;
  return false;
}

export function mapWorkspaceRoleToProjectRole(role: WorkspaceRoleId): "owner" | "editor" | "viewer" {
  if (role === "owner") return "owner";
  if (role === "admin" || role === "producer" || role === "creative_director" || role === "editor" || role === "audio_engineer" || role === "publisher") {
    return "editor";
  }
  return "viewer";
}

export type AssignmentRecord = {
  assignee_id: string;
  status: "todo" | "in_progress" | "in_review" | "approved" | "blocked";
  priority: "low" | "medium" | "high" | "urgent";
  due_at?: string | null;
};

export type MemberWorkload = {
  userId: string;
  activeTasks: number;
  inReviewTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  urgentTasks: number;
  loadScore: number;
};

export function calculateMemberWorkload(
  userId: string,
  assignments: AssignmentRecord[],
  nowMs = Date.now()
): MemberWorkload {
  const mine = assignments.filter(a => a.assignee_id === userId && a.status !== "approved");
  let inReviewTasks = 0;
  let blockedTasks = 0;
  let overdueTasks = 0;
  let urgentTasks = 0;
  let loadScore = 0;

  for (const task of mine) {
    if (task.status === "in_review") inReviewTasks++;
    if (task.status === "blocked") blockedTasks++;
    if (task.priority === "urgent") {
      urgentTasks++;
      loadScore += 3;
    } else if (task.priority === "high") {
      loadScore += 2;
    } else {
      loadScore += 1;
    }
    if (task.due_at && new Date(task.due_at).getTime() < nowMs) {
      overdueTasks++;
    }
  }

  return {
    userId,
    activeTasks: mine.length,
    inReviewTasks,
    blockedTasks,
    overdueTasks,
    urgentTasks,
    loadScore,
  };
}
