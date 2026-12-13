import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300
): boolean {
  if (!signatureHeader || !webhookSecret || !rawBody || rawBody.length > 1_000_000) return false;
  const fields = signatureHeader.split(",").map(part => part.trim().split("=", 2));
  const timestampText = fields.find(([key]) => key === "t")?.[1];
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const expected = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest();
  const signatures = fields
    .filter(([key, value]) => key === "v1" && typeof value === "string" && /^[a-f0-9]{64}$/i.test(value))
    .map(([, value]) => Buffer.from(value, "hex"));

  return signatures.some(candidate => candidate.length === expected.length && timingSafeEqual(candidate, expected));
}

export type StripePlanTier = "creator" | "professional" | "studio";

export function stripePriceTier(priceId: string | null | undefined, env: Record<string, string | undefined> = process.env): StripePlanTier | null {
  if (!priceId) return null;
  if (priceId === env.STRIPE_PRICE_ID_CREATOR) return "creator";
  if (priceId === env.STRIPE_PRICE_ID_PROFESSIONAL) return "professional";
  if (priceId === env.STRIPE_PRICE_ID_STUDIO) return "studio";
  return null;
}

export function stripeSubscriptionStatus(status: string): "active" | "past_due" | "cancelled" | "trialing" {
  if (status === "active") return "active";
  if (status === "trialing") return "trialing";
  if (status === "past_due" || status === "unpaid" || status === "incomplete") return "past_due";
  return "cancelled";
}
