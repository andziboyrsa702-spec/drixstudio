import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canTransitionCampaignStatus,
  computeCampaignFunnel,
  evaluatePlatformAdminAccess,
  sanitizeAuditMetadata,
} from "../platform-admin-engine.ts";

test("deny-by-default blocks non-admins, workspace owners, revoked admins and non-AAL2 sessions", () => {
  assert.deepEqual(evaluatePlatformAdminAccess({ role: undefined, aalLevel: "aal2" }), { allowed: false, reason: "not_admin" });
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "owner", aalLevel: "aal2" }), { allowed: false, reason: "not_admin" });
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "platform_admin", revokedAt: "2026-12-22T00:00:00Z", aalLevel: "aal2" }), { allowed: false, reason: "revoked" });
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "platform_owner", mfaRequired: true, aalLevel: "aal1" }), { allowed: false, reason: "mfa_required" });
  assert.equal(evaluatePlatformAdminAccess({ role: "platform_owner", mfaRequired: true, aalLevel: "aal2", permission: "billing.manage" }).allowed, true);
});

test("granular permissions isolate campaign manager from billing and security", () => {
  assert.equal(evaluatePlatformAdminAccess({ role: "campaign_manager", aalLevel: "aal2", permission: "campaign.publish" }).allowed, true);
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "campaign_manager", aalLevel: "aal2", permission: "billing.manage" }), { allowed: false, reason: "forbidden" });
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "campaign_manager", aalLevel: "aal2", permission: "security.respond" }), { allowed: false, reason: "forbidden" });
  assert.deepEqual(evaluatePlatformAdminAccess({ role: "read_only_auditor", aalLevel: "aal2", permission: "users.suspend" }), { allowed: false, reason: "forbidden" });
});

test("sanitizeAuditMetadata redacts secrets, tokens and passwords", () => {
  const cleaned = sanitizeAuditMetadata({
    action: "update",
    password: "secret",
    access_token: "tok",
    nested: { stream_key: "rtmp-123", ok: true },
  });
  assert.equal(cleaned?.password, "[redacted]");
  assert.equal(cleaned?.access_token, "[redacted]");
  assert.equal((cleaned?.nested as Record<string, unknown>)?.stream_key, "[redacted]");
  assert.equal((cleaned?.nested as Record<string, unknown>)?.ok, true);
});

test("campaign status transitions prevent resurrecting completed or cancelled campaigns", () => {
  assert.equal(canTransitionCampaignStatus("draft", "active"), true);
  assert.equal(canTransitionCampaignStatus("active", "paused"), true);
  assert.equal(canTransitionCampaignStatus("completed", "active"), false);
  assert.equal(canTransitionCampaignStatus("cancelled", "active"), false);
});

test("computeCampaignFunnel separates eligible, sent, delivered, viewed, activated and converted", () => {
  const funnel = computeCampaignFunnel({
    eligible: 100,
    sent: 80,
    delivered: 76,
    failed: 4,
    viewed: 40,
    activated: 10,
    converted: 3,
  });
  assert.equal(funnel.deliveryRatePct, 95);
  assert.equal(funnel.activationRatePct, 25);
  assert.equal(funnel.conversionRatePct, 30);
});
