import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { stripePriceTier, stripeSubscriptionStatus, verifyStripeSignature } from "../stripe-webhook.js";

const secret = "whsec_test_drix";
const now = 1_800_000_000;
const body = JSON.stringify({ id: "evt_test", type: "checkout.session.completed" });
function signature(timestamp: number, rawBody = body) {
  const digest = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

test("Stripe signature accepts a valid raw-body signature", () => {
  assert.equal(verifyStripeSignature(body, signature(now), secret, now), true);
});

test("Stripe signature rejects tampered bodies and invalid secrets", () => {
  assert.equal(verifyStripeSignature(body + " ", signature(now), secret, now), false);
  assert.equal(verifyStripeSignature(body, signature(now), "wrong-secret", now), false);
});

test("Stripe signature rejects stale timestamps and malformed headers", () => {
  assert.equal(verifyStripeSignature(body, signature(now - 301), secret, now), false);
  assert.equal(verifyStripeSignature(body, "t=nope,v1=bad", secret, now), false);
  assert.equal(verifyStripeSignature(body, null, secret, now), false);
});

test("Stripe price mapping fails closed for unconfigured or unknown prices", () => {
  const env = { STRIPE_PRICE_ID_CREATOR: "price_creator", STRIPE_PRICE_ID_PROFESSIONAL: "price_pro", STRIPE_PRICE_ID_STUDIO: "price_studio" } as NodeJS.ProcessEnv;
  assert.equal(stripePriceTier("price_pro", env), "professional");
  assert.equal(stripePriceTier("price_unknown", env), null);
  assert.equal(stripePriceTier("price_creator", {} as NodeJS.ProcessEnv), null);
});

test("Stripe subscription statuses map to the database allow-list", () => {
  assert.equal(stripeSubscriptionStatus("active"), "active");
  assert.equal(stripeSubscriptionStatus("trialing"), "trialing");
  assert.equal(stripeSubscriptionStatus("past_due"), "past_due");
  assert.equal(stripeSubscriptionStatus("unpaid"), "past_due");
  assert.equal(stripeSubscriptionStatus("canceled"), "cancelled");
});
