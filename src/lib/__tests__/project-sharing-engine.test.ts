import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkShareRateLimit,
  evaluateShareAccess,
  generateShareToken,
  hashSharePassword,
  hashShareToken,
  normalizeAllowedEmails,
  verifySharePassword,
} from "../project-sharing-engine.ts";

test("generateShareToken and hashShareToken produce deterministic SHA-256 hashes", () => {
  const token = generateShareToken();
  assert.ok(token.length >= 40);
  const h1 = hashShareToken(token);
  const h2 = hashShareToken(token);
  assert.equal(h1, h2);
  assert.match(h1, /^[0-9a-f]{64}$/);
});

test("scrypt password hashing verifies matching password and rejects wrong one", () => {
  const { salt, hash } = hashSharePassword("CorrectHorse42!");
  assert.equal(verifySharePassword("CorrectHorse42!", salt, hash), true);
  assert.equal(verifySharePassword("WrongPass!", salt, hash), false);
});

test("evaluateShareAccess blocks revoked, expired, restricted and unverified password links", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  assert.deepEqual(evaluateShareAccess({ accessType: "anyone_with_link", permission: "view", hasPassword: false, allowDownloads: false, allowComments: false, revokedAt: "2026-12-22T00:00:00Z" }, { nowMs: now }), { allowed: false, reason: "revoked" });
  assert.deepEqual(evaluateShareAccess({ accessType: "anyone_with_link", permission: "view", hasPassword: false, allowDownloads: false, allowComments: false, expiresAt: "2026-12-20T00:00:00Z" }, { nowMs: now }), { allowed: false, reason: "expired" });
  assert.deepEqual(evaluateShareAccess({ accessType: "restricted", permission: "review", allowedEmails: ["client@example.com"], hasPassword: false, allowDownloads: false, allowComments: true }, { nowMs: now, email: "other@example.com" }), { allowed: false, reason: "email_restricted" });
  assert.deepEqual(evaluateShareAccess({ accessType: "client_review", permission: "review", hasPassword: true, allowDownloads: false, allowComments: true }, { nowMs: now, passwordVerified: false }), { allowed: false, reason: "password_required" });

  // Public preview never escalates beyond view
  const pub = evaluateShareAccess({ accessType: "public_preview", permission: "edit", hasPassword: false, allowDownloads: false, allowComments: true }, { nowMs: now });
  assert.equal(pub.allowed, true);
  if (pub.allowed) assert.equal(pub.effectivePermission, "view");
});

test("normalizeAllowedEmails deduplicates and strips invalid entries", () => {
  assert.deepEqual(normalizeAllowedEmails("A@B.com, bad, a@b.com; client@studio.co"), ["a@b.com", "client@studio.co"]);
});

test("checkShareRateLimit caps requests inside window", () => {
  const key = `test-limit-${Math.random()}`;
  assert.equal(checkShareRateLimit(key, 2, 1000, 100), true);
  assert.equal(checkShareRateLimit(key, 2, 1000, 200), true);
  assert.equal(checkShareRateLimit(key, 2, 1000, 300), false);
  assert.equal(checkShareRateLimit(key, 2, 1000, 1500), true);
});
