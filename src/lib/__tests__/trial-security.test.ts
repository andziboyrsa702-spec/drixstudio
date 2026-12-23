import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildNotificationIdempotencyKey,
  isTrialAndCampaignActive,
  isTrialCurrentlyActive,
  validateTrialEligibility,
} from "../trial-engine.ts";
import { resolvePlanTierWithTrial } from "../entitlement-access.ts";

const NOW = Date.parse("2026-12-23T12:00:00Z");

const baseCampaign = {
  id: "camp-7d",
  status: "active",
  campaignType: "trial_7d",
  targetAudience: "all_free",
  trialPlanTier: "professional" as const,
  trialDurationDays: 7,
  allowRepeatActivation: false,
  activationCount: 0,
  startsAt: "2026-12-20T00:00:00Z",
  endsAt: "2026-12-30T00:00:00Z",
};

test("validateTrialEligibility approves eligible free users and blocks duplicates or paid users", () => {
  const ok = validateTrialEligibility(
    baseCampaign,
    { userId: "u1", currentPaidTier: "starter", hasActivePaidSub: false },
    [],
    NOW
  );
  assert.equal(ok.eligible, true);
  if (ok.eligible) assert.equal(ok.planTier, "professional");

  const dup = validateTrialEligibility(
    baseCampaign,
    { userId: "u1", currentPaidTier: "starter", hasActivePaidSub: false },
    [{ campaignId: "camp-7d", status: "expired", expiresAt: "2026-12-21T00:00:00Z" }],
    NOW
  );
  assert.equal(dup.eligible, false);

  const paid = validateTrialEligibility(
    baseCampaign,
    { userId: "u2", currentPaidTier: "creator", hasActivePaidSub: true },
    [],
    NOW
  );
  assert.equal(paid.eligible, false);
});

test("expired, cancelled or revoked trials grant zero premium entitlement", () => {
  assert.equal(isTrialCurrentlyActive({ status: "active", expires_at: "2026-12-20T00:00:00Z" }, NOW), false);
  assert.equal(isTrialCurrentlyActive({ status: "revoked", expires_at: "2026-12-29T00:00:00Z" }, NOW), false);
  assert.equal(isTrialCurrentlyActive({ status: "active", expires_at: "2026-12-29T00:00:00Z" }, NOW), true);

  assert.equal(
    resolvePlanTierWithTrial(null, { plan_tier: "studio", status: "active", expires_at: "2026-12-20T00:00:00Z" }, NOW),
    "starter"
  );
  assert.equal(
    resolvePlanTierWithTrial(null, { plan_tier: "professional", status: "active", expires_at: "2026-12-29T00:00:00Z" }, NOW),
    "professional"
  );
});

test("orphaned active trial rows from ended, cancelled or paused campaigns grant zero entitlement", () => {
  const future = "2026-12-30T00:00:00Z";
  assert.equal(
    isTrialAndCampaignActive({ status: "active", expires_at: future, platform_campaigns: { status: "active" } }, NOW),
    true
  );
  assert.equal(
    isTrialAndCampaignActive({ status: "active", expires_at: future, platform_campaigns: { status: "completed" } }, NOW),
    false
  );
  assert.equal(
    isTrialAndCampaignActive({ status: "active", expires_at: future, platform_campaigns: { status: "cancelled" } }, NOW),
    false
  );
  assert.equal(
    isTrialAndCampaignActive({ status: "active", expires_at: future, platform_campaigns: { status: "paused" } }, NOW),
    false
  );
  assert.equal(
    isTrialAndCampaignActive({ status: "active", expires_at: future, platform_campaigns: [{ status: "completed" }] }, NOW),
    false
  );
});

test("idempotency keys are deterministic per campaign and recipient", () => {
  const k1 = buildNotificationIdempotencyKey("camp-1", "user-1");
  const k2 = buildNotificationIdempotencyKey("camp-1", "user-1");
  const k3 = buildNotificationIdempotencyKey("camp-1", "user-2");
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});
