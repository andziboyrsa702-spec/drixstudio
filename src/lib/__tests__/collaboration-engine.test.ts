import assert from "node:assert/strict";
import { test } from "node:test";
import { detectVersionConflict, normalizePresenceState } from "../collaboration-engine.ts";

test("normalizePresenceState deduplicates users and drops stale entries", () => {
  const now = 100_000;
  const active = normalizePresenceState(
    {
      u1: [
        { userId: "u1", displayName: "Alex", activity: "Editing", lastSeenMs: now - 10_000 },
        { userId: "u1", displayName: "Alex", activity: "Reviewing", lastSeenMs: now - 2_000 },
      ],
      u2: [{ userId: "u2", displayName: "Sam", activity: "Idle", lastSeenMs: now - 200_000 }],
    },
    now,
    90_000
  );
  assert.equal(active.length, 1);
  assert.equal(active[0]?.activity, "Reviewing");
});

test("detectVersionConflict flags stale working copies without overwriting", () => {
  assert.equal(detectVersionConflict(3, 3).hasConflict, false);
  const conflict = detectVersionConflict(2, 4);
  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.recommendation, "reload_and_merge");
});
