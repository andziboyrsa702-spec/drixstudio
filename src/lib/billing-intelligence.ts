// Pure billing, seat-allowance & usage-intelligence engine for DRIX STUDIO.
// Strictly zero fabricated FX rates, invoices, payment statuses or tax calculations.

import { ENTITLEMENTS, type PlanTier } from "./entitlements.ts";

export type CurrencyPreference = "USD" | "ZAR";

export type SeatUtilization = {
  activeSeats: number;
  pendingInvites: number;
  totalCommitted: number;
  seatLimit: number;
  remainingSeats: number;
  pct: number;
  status: "ok" | "approaching" | "full" | "exceeded";
  message: string;
};

export function evaluateSeatUtilization(
  activeSeats: number,
  pendingInvites: number,
  seatLimit: number
): SeatUtilization {
  const safeActive = Math.max(0, Math.floor(activeSeats));
  const safePending = Math.max(0, Math.floor(pendingInvites));
  const safeLimit = Math.max(1, Math.floor(seatLimit));
  const totalCommitted = safeActive + safePending;
  const remainingSeats = Math.max(0, safeLimit - totalCommitted);
  const pct = Math.min(100, Math.round((totalCommitted / safeLimit) * 100));

  if (totalCommitted > safeLimit) {
    return {
      activeSeats: safeActive,
      pendingInvites: safePending,
      totalCommitted,
      seatLimit: safeLimit,
      remainingSeats: 0,
      pct: 100,
      status: "exceeded",
      message: `${totalCommitted} committed seats exceed your ${safeLimit}-seat allowance. Upgrade or revoke pending invitations.`,
    };
  }
  if (totalCommitted === safeLimit) {
    return {
      activeSeats: safeActive,
      pendingInvites: safePending,
      totalCommitted,
      seatLimit: safeLimit,
      remainingSeats: 0,
      pct: 100,
      status: "full",
      message: `All ${safeLimit} seat${safeLimit === 1 ? "" : "s"} are currently allocated.`,
    };
  }
  if (pct >= 80) {
    return {
      activeSeats: safeActive,
      pendingInvites: safePending,
      totalCommitted,
      seatLimit: safeLimit,
      remainingSeats,
      pct,
      status: "approaching",
      message: `${remainingSeats} seat${remainingSeats === 1 ? "" : "s"} remaining before reaching your ${safeLimit}-seat plan limit.`,
    };
  }
  return {
    activeSeats: safeActive,
    pendingInvites: safePending,
    totalCommitted,
    seatLimit: safeLimit,
    remainingSeats,
    pct,
    status: "ok",
    message: `${remainingSeats} of ${safeLimit} seat${safeLimit === 1 ? "" : "s"} available.`,
  };
}

export type MeterSummary = {
  id: "storage" | "render_minutes" | "transcription_minutes" | "shorts";
  label: string;
  used: number;
  limit: number;
  remaining: number;
  pct: number;
  alert: boolean;
};

export function evaluateUsageMeter(
  id: MeterSummary["id"],
  label: string,
  used: number,
  limit: number,
  alertThresholdPct = 80
): MeterSummary {
  const safeUsed = Math.max(0, used);
  const safeLimit = Math.max(1, limit);
  const pct = Math.min(100, Math.round((safeUsed / safeLimit) * 100));
  return {
    id,
    label,
    used: safeUsed,
    limit: safeLimit,
    remaining: Math.max(0, safeLimit - safeUsed),
    pct,
    alert: pct >= Math.max(10, Math.min(100, alertThresholdPct)),
  };
}

export function formatPlanPricing(
  tier: PlanTier,
  currency: CurrencyPreference,
  zarPriceConfigured: boolean
): { display: string; checkoutAvailable: boolean; note: string } {
  const plan = ENTITLEMENTS[tier];
  if (tier === "starter") {
    return {
      display: currency === "ZAR" ? "R0" : "$0",
      checkoutAvailable: false,
      note: "Free starter allowance",
    };
  }
  if (currency === "ZAR") {
    if (zarPriceConfigured) {
      return {
        display: "ZAR Billing",
        checkoutAvailable: true,
        note: "Charged via configured Stripe ZAR price ID",
      };
    }
    return {
      display: `Quote required ($${plan.monthlyUsd} USD list)`,
      checkoutAvailable: false,
      note: "ZAR checkout requires configured Stripe ZAR price IDs. No exchange rate is estimated.",
    };
  }
  return {
    display: `$${plan.monthlyUsd}`,
    checkoutAvailable: true,
    note: "Billed monthly in USD via Stripe",
  };
}

export function computeMonthlyDeltaPct(currentValue: number, previousValue: number): number | null {
  if (!Number.isFinite(currentValue) || !Number.isFinite(previousValue)) return null;
  if (previousValue <= 0) return null;
  return Math.round(((currentValue - previousValue) / previousValue) * 100);
}

export type BillingUsageRow = {
  project_id: string | null;
  metric: string;
  quantity: number;
  created_at: string;
};

export type MonthlyUsageBucket = {
  monthKey: string; // YYYY-MM
  renderMinutes: number;
  transcriptionMinutes: number;
  shortsGenerated: number;
};

export function aggregateMonthlyUsage(rows: BillingUsageRow[], monthKeys: string[]): MonthlyUsageBucket[] {
  const map = new Map<string, MonthlyUsageBucket>();
  for (const key of monthKeys) {
    map.set(key, { monthKey: key, renderMinutes: 0, transcriptionMinutes: 0, shortsGenerated: 0 });
  }
  for (const row of rows) {
    const key = String(row.created_at ?? "").slice(0, 7);
    const bucket = map.get(key);
    if (!bucket) continue;
    const qty = Math.max(0, Number(row.quantity) || 0);
    if (row.metric === "render_seconds") bucket.renderMinutes += qty / 60;
    else if (row.metric === "transcription_seconds") bucket.transcriptionMinutes += qty / 60;
    else if (row.metric === "short_generated") bucket.shortsGenerated += qty;
  }
  return monthKeys.map(key => {
    const b = map.get(key)!;
    return {
      monthKey: key,
      renderMinutes: Math.ceil(b.renderMinutes),
      transcriptionMinutes: Math.ceil(b.transcriptionMinutes),
      shortsGenerated: Math.round(b.shortsGenerated),
    };
  });
}

export function getRecentMonthKeys(count = 6, anchorDate = new Date()): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function sanitizeBillingProfile(input: unknown) {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const pct = (v: unknown, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(10, Math.min(100, Math.round(n)));
  };
  return {
    company_name: str(raw.company_name, 120),
    billing_email: str(raw.billing_email, 320),
    tax_id: str(raw.tax_id, 80),
    country_code: (str(raw.country_code, 3) || "ZA").toUpperCase(),
    address_line1: str(raw.address_line1, 160),
    city: str(raw.city, 80),
    postal_code: str(raw.postal_code, 32),
    currency_preference: raw.currency_preference === "ZAR" ? ("ZAR" as const) : ("USD" as const),
    monthly_alert_pct: pct(raw.monthly_alert_pct, 80),
    storage_alert_pct: pct(raw.storage_alert_pct, 85),
  };
}
