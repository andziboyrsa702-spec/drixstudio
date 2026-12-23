import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateMemberWorkload,
  canAssignRole,
  hasWorkspacePermission,
  mapWorkspaceRoleToProjectRole,
  resolveEffectivePermissions,
  sanitizePermissions,
  WORKSPACE_ROLE_LIST,
} from "../team-rbac-engine.ts";

test("all 10 organisational roles exist in ranked order", () => {
  assert.equal(WORKSPACE_ROLE_LIST.length, 10);
  assert.equal(WORKSPACE_ROLE_LIST[0]?.id, "owner");
  assert.equal(WORKSPACE_ROLE_LIST[WORKSPACE_ROLE_LIST.length - 1]?.id, "viewer");
});

test("granular permissions enforce owner, admin, client and custom role boundaries", () => {
  assert.equal(hasWorkspacePermission("owner", "billing.manage"), true);
  assert.equal(hasWorkspacePermission("admin", "billing.manage"), false);
  assert.equal(hasWorkspacePermission("admin", "team.manage_roles"), true);
  assert.equal(hasWorkspacePermission("reviewer", "review.approve"), true);
  assert.equal(hasWorkspacePermission("viewer", "media.upload"), false);

  const clientPerms = resolveEffectivePermissions("client", [
    "billing.manage",
    "project.delete",
    "review.approve",
  ]);
  assert.ok(clientPerms.includes("client.deliverables_only"));
  assert.ok(!clientPerms.includes("billing.manage"));
  assert.ok(!clientPerms.includes("project.delete"));
  assert.ok(clientPerms.includes("review.approve"));
});

test("sanitizePermissions strips unknown keys", () => {
  const cleaned = sanitizePermissions(["media.upload", "root.override", "media.upload", 42]);
  assert.deepEqual(cleaned, ["media.upload"]);
});

test("canAssignRole prevents privilege escalation", () => {
  assert.equal(canAssignRole("owner", "admin"), true);
  assert.equal(canAssignRole("owner", "owner"), false);
  assert.equal(canAssignRole("admin", "producer"), true);
  assert.equal(canAssignRole("admin", "admin"), false);
  assert.equal(canAssignRole("editor", "viewer"), false);
});

test("mapWorkspaceRoleToProjectRole preserves 3-role DB compatibility", () => {
  assert.equal(mapWorkspaceRoleToProjectRole("owner"), "owner");
  assert.equal(mapWorkspaceRoleToProjectRole("editor"), "editor");
  assert.equal(mapWorkspaceRoleToProjectRole("audio_engineer"), "editor");
  assert.equal(mapWorkspaceRoleToProjectRole("client"), "viewer");
  assert.equal(mapWorkspaceRoleToProjectRole("reviewer"), "viewer");
});

test("calculateMemberWorkload aggregates active, overdue, blocked and urgent tasks", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  const workload = calculateMemberWorkload(
    "user-1",
    [
      { assignee_id: "user-1", status: "in_progress", priority: "urgent", due_at: "2026-12-20T00:00:00Z" },
      { assignee_id: "user-1", status: "in_review", priority: "high", due_at: "2026-12-28T00:00:00Z" },
      { assignee_id: "user-1", status: "blocked", priority: "medium" },
      { assignee_id: "user-1", status: "approved", priority: "urgent" },
      { assignee_id: "user-2", status: "todo", priority: "urgent" },
    ],
    now
  );
  assert.equal(workload.activeTasks, 3);
  assert.equal(workload.inReviewTasks, 1);
  assert.equal(workload.blockedTasks, 1);
  assert.equal(workload.overdueTasks, 1);
  assert.equal(workload.urgentTasks, 1);
  assert.equal(workload.loadScore, 6);
});
