import test from "node:test";
import assert from "node:assert/strict";
import { getEntitlements } from "../entitlements.js";
import { canCreateProject, canUseResolution, resolvePlanTier } from "../entitlement-access.js";

test("inactive and malformed subscriptions always resolve to Starter", () => {
  assert.equal(resolvePlanTier(null), "starter");
  assert.equal(resolvePlanTier({ plan_tier: "studio", status: "cancelled" }), "starter");
  assert.equal(resolvePlanTier({ plan_tier: "unknown", status: "active" }), "starter");
});

test("active subscription resolves only an allow-listed paid tier", () => {
  assert.equal(resolvePlanTier({ plan_tier: "professional", status: "active" }), "professional");
  assert.equal(resolvePlanTier({ plan_tier: "creator", status: "trialing" }), "creator");
});

test("project creation respects finite plan limits and unlimited tiers", () => {
  assert.equal(canCreateProject(getEntitlements("starter"), 4), true);
  assert.equal(canCreateProject(getEntitlements("starter"), 5), false);
  assert.equal(canCreateProject(getEntitlements("professional"), 1000), true);
  assert.equal(canCreateProject(getEntitlements("starter"), Number.NaN), false);
});

test("requested export resolution cannot exceed the plan maximum", () => {
  assert.equal(canUseResolution(getEntitlements("creator"), "1440p"), true);
  assert.equal(canUseResolution(getEntitlements("creator"), "4k"), false);
  assert.equal(canUseResolution(getEntitlements("professional"), "4k"), true);
});

test("monthly Shorts quotas are defined for every plan", () => {
  assert.equal(getEntitlements("starter").limits.shortsPerMonth, 10);
  assert.equal(getEntitlements("creator").limits.shortsPerMonth, 50);
  assert.equal(getEntitlements("professional").limits.shortsPerMonth, 200);
  assert.equal(getEntitlements("studio").limits.shortsPerMonth, 1000);
});
