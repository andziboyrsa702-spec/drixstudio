import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aggregateMonthlyUsage,
  computeMonthlyDeltaPct,
  evaluateSeatUtilization,
  evaluateUsageMeter,
  formatPlanPricing,
  getRecentMonthKeys,
  sanitizeBillingProfile,
} from "../billing-intelligence.ts";

test("evaluateSeatUtilization reports ok, approaching, full and exceeded states", () => {
  assert.equal(evaluateSeatUtilization(1, 0, 5).status, "ok");
  assert.equal(evaluateSeatUtilization(3, 1, 5).status, "approaching");
  assert.equal(evaluateSeatUtilization(4, 1, 5).status, "full");
  assert.equal(evaluateSeatUtilization(5, 1, 5).status, "exceeded");
});

test("evaluateUsageMeter flags alert threshold accurately", () => {
  const below = evaluateUsageMeter("storage", "Storage", 50, 100, 80);
  assert.equal(below.alert, false);
  const above = evaluateUsageMeter("render_minutes", "Render min", 85, 100, 80);
  assert.equal(above.alert, true);
  assert.equal(above.remaining, 15);
});

test("formatPlanPricing never invents ZAR exchange rates", () => {
  const usd = formatPlanPricing("creator", "USD", false);
  assert.equal(usd.display, "$29");
  assert.equal(usd.checkoutAvailable, true);

  const zarUnconfigured = formatPlanPricing("creator", "ZAR", false);
  assert.equal(zarUnconfigured.checkoutAvailable, false);
  assert.ok(zarUnconfigured.note.includes("No exchange rate is estimated"));

  const zarConfigured = formatPlanPricing("creator", "ZAR", true);
  assert.equal(zarConfigured.checkoutAvailable, true);
});

test("aggregateMonthlyUsage buckets render, transcription and shorts accurately", () => {
  const keys = getRecentMonthKeys(3, new Date("2026-12-23T00:00:00Z"));
  assert.deepEqual(keys, ["2026-10", "2026-11", "2026-12"]);
  const buckets = aggregateMonthlyUsage(
    [
      { project_id: "p1", metric: "render_seconds", quantity: 150, created_at: "2026-12-10T00:00:00Z" },
      { project_id: "p1", metric: "transcription_seconds", quantity: 60, created_at: "2026-12-11T00:00:00Z" },
      { project_id: "p2", metric: "short_generated", quantity: 4, created_at: "2026-11-05T00:00:00Z" },
    ],
    keys
  );
  assert.equal(buckets[2]?.renderMinutes, 3);
  assert.equal(buckets[2]?.transcriptionMinutes, 1);
  assert.equal(buckets[1]?.shortsGenerated, 4);
});

test("computeMonthlyDeltaPct handles zero baseline honestly", () => {
  assert.equal(computeMonthlyDeltaPct(50, 0), null);
  assert.equal(computeMonthlyDeltaPct(150, 100), 50);
});

test("sanitizeBillingProfile clamps alerts and currency", () => {
  const cleaned = sanitizeBillingProfile({
    company_name: "  Drixel Labs  ",
    currency_preference: "EUR",
    monthly_alert_pct: 5,
    storage_alert_pct: 150,
    country_code: "za",
  });
  assert.equal(cleaned.company_name, "Drixel Labs");
  assert.equal(cleaned.currency_preference, "USD");
  assert.equal(cleaned.monthly_alert_pct, 10);
  assert.equal(cleaned.storage_alert_pct, 100);
  assert.equal(cleaned.country_code, "ZA");
});
