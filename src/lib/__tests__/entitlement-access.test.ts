import test from "node:test";
import assert from "node:assert/strict";
import { getEntitlements, minimumTierForCapability } from "../entitlements.js";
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

test("minimumTierForCapability maps every gated feature to the lowest qualifying plan", () => {
  assert.equal(minimumTierForCapability("multiCamPodcast"), "creator");
  assert.equal(minimumTierForCapability("directPublishing"), "creator");
  assert.equal(minimumTierForCapability("lanMixerControl"), "creator");
  assert.equal(minimumTierForCapability("livingBrandBook"), "professional");
  assert.equal(minimumTierForCapability("clientDeliveryPackages"), "professional");
  assert.equal(minimumTierForCapability("passwordShareLinks"), "professional");
  assert.equal(minimumTierForCapability("customRoles"), "studio");
});

test("live camera and RTMP limits scale accurately by plan tier", () => {
  assert.equal(getEntitlements("starter").limits.maxLiveCameras, 2);
  assert.equal(getEntitlements("creator").limits.maxLiveCameras, 4);
  assert.equal(getEntitlements("professional").limits.maxLiveCameras, 6);
  assert.equal(getEntitlements("studio").limits.maxLiveCameras, 12);
  assert.equal(getEntitlements("starter").limits.maxRtmpDestinations, 1);
  assert.equal(getEntitlements("creator").limits.maxRtmpDestinations, 2);
  assert.equal(getEntitlements("professional").limits.maxRtmpDestinations, 4);
  assert.equal(getEntitlements("studio").limits.maxRtmpDestinations, 8);
});
