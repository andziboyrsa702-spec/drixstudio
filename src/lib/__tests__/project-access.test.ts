import test from "node:test";
import assert from "node:assert/strict";
import { canEditProject, resolveProjectAccessRole } from "../project-access.js";

test("project owner is resolved independently of membership rows", () => {
  assert.equal(resolveProjectAccessRole("user-a", "user-a", null), "owner");
});

test("editor can perform paid project operations", () => {
  assert.equal(canEditProject(resolveProjectAccessRole("user-b", "user-a", "editor")), true);
});

test("viewer cannot queue exports or invoke paid transcription", () => {
  assert.equal(canEditProject(resolveProjectAccessRole("user-b", "user-a", "viewer")), false);
});

test("a user without a membership cannot inherit another account's project role", () => {
  assert.equal(resolveProjectAccessRole("user-b", "user-a", null), null);
  assert.equal(canEditProject(resolveProjectAccessRole("user-b", "user-a", null)), false);
});

test("unknown role values fail closed", () => {
  assert.equal(resolveProjectAccessRole("user-b", "user-a", "admin"), null);
});
