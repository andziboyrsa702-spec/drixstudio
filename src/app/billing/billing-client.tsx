"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  FileText,
  HardDrive,
  Layers,
  Receipt,
  Users,
  Video,
} from "lucide-react";
import { ENTITLEMENTS, FEATURE_PLAN_MATRIX, getEntitlements, type PlanTier } from "@/lib/entitlements";
import { PlanBadge } from "@/components/plan-gate";
import { formatBytes } from "@/lib/timecode";
import {
  evaluateSeatUtilization,
  evaluateUsageMeter,
  formatPlanPricing,
  type CurrencyPreference,
} from "@/lib/billing-intelligence";
import { UpgradeButton } from "./upgrade-button";
import { TrialOfferBanner } from "@/components/trial-offer-banner";
import { BillingPortalButton } from "./portal-button";

type BillingTab = "overview" | "plans" | "payment" | "invoices" | "usage" | "seats" | "org" | "alerts";

const TABS: ReadonlyArray<{ id: BillingTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "plans", label: "Plans & Subscriptions" },
  { id: "payment", label: "Payment & Portal" },
  { id: "invoices", label: "Invoices & History" },
  { id: "usage", label: "Usage Analytics" },
  { id: "seats", label: "Team & Seats" },
  { id: "org", label: "Organisation & Tax" },
  { id: "alerts", label: "Limits & Alerts" },
];

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  currency: string;
  amountPaidCents: number;
  amountDueCents: number;
  createdAt: string;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
};

type MonthlyBucket = {
  monthKey: string;
  renderMinutes: number;
  transcriptionMinutes: number;
  shortsGenerated: number;
};

type ProjectUsage = {
  projectId: string;
  projectName: string;
  storageBytes: number;
  renderJobs: number;
  completedRenders: number;
  renderMinutes: number;
  shorts: number;
};

type BillingProfile = {
  company_name: string;
  billing_email: string;
  tax_id: string;
  country_code: string;
  address_line1: string;
  city: string;
  postal_code: string;
  currency_preference: CurrencyPreference;
  monthly_alert_pct: number;
  storage_alert_pct: number;
};

export function BillingClient({
  currentTier,
  subscriptionStatus,
  activeTrial,
  periodEnd,
  hasStripeCustomer,
  stripeConfigured,
  portalEnabled,
  zarPriceConfigured,
  metrics,
  seatCounts,
  userEmail,
}: {
  currentTier: PlanTier;
  subscriptionStatus: string;
  activeTrial?: { planTier: string; expiresAt: string } | null;
  periodEnd: string | null;
  hasStripeCustomer: boolean;
  stripeConfigured: boolean;
  portalEnabled: boolean;
  zarPriceConfigured: boolean;
  metrics: {
    projectCount: number;
    mediaBytes: number;
    exportBytes: number;
    totalBytes: number;
    totalJobs: number;
    completedRenders: number;
    renderMinutesUsed: number;
    transcriptionMinutesUsed: number;
    shortsGeneratedUsed: number;
  };
  seatCounts: { activeSeats: number; pendingInvites: number };
  userEmail: string;
}) {
  const [tab, setTab] = useState<BillingTab>("overview");
  const [currency, setCurrency] = useState<CurrencyPreference>("USD");

  const [invoicesState, setInvoicesState] = useState<{
    loaded: boolean;
    available: boolean;
    reason?: string;
    invoices: InvoiceRow[];
  }>({ loaded: false, available: false, invoices: [] });

  const [usageData, setUsageData] = useState<{ monthly: MonthlyBucket[]; projects: ProjectUsage[] } | null>(null);

  const [profile, setProfile] = useState<BillingProfile>({
    company_name: "",
    billing_email: userEmail,
    tax_id: "",
    country_code: "ZA",
    address_line1: "",
    city: "",
    postal_code: "",
    currency_preference: "USD",
    monthly_alert_pct: 80,
    storage_alert_pct: 85,
  });
  const [profileMigrationPending, setProfileMigrationPending] = useState(false);
  const [profileStatus, setProfileStatus] = useState("");

  const activePlan = getEntitlements(currentTier);
  const isTrialActive = Boolean(activeTrial && activeTrial.planTier === currentTier);
  const subscriptionIsActive = subscriptionStatus === "active" || subscriptionStatus === "trialing" || isTrialActive;

  const seatInfo = useMemo(
    () => evaluateSeatUtilization(seatCounts.activeSeats, seatCounts.pendingInvites, activePlan.limits.teamSeats),
    [seatCounts.activeSeats, seatCounts.pendingInvites, activePlan.limits.teamSeats]
  );

  const meters = useMemo(() => [
    evaluateUsageMeter("storage", "Cloud Storage", metrics.totalBytes, activePlan.limits.storageBytes, profile.storage_alert_pct),
    evaluateUsageMeter("render_minutes", "Render Minutes", metrics.renderMinutesUsed, activePlan.limits.renderMinutesPerMonth, profile.monthly_alert_pct),
    evaluateUsageMeter("transcription_minutes", "Transcription Minutes", metrics.transcriptionMinutesUsed, activePlan.limits.transcriptionMinutesPerMonth, profile.monthly_alert_pct),
    evaluateUsageMeter("shorts", "Shorts Generated", metrics.shortsGeneratedUsed, activePlan.limits.shortsPerMonth, profile.monthly_alert_pct),
  ], [metrics, activePlan, profile.storage_alert_pct, profile.monthly_alert_pct]);

  const activeAlerts = meters.filter(m => m.alert);

  useEffect(() => {
    void fetch("/api/billing/profile", { cache: "no-store" })
      .then(r => r.json())
      .then(data => {
        setProfileMigrationPending(Boolean(data.migrationPending));
        if (data.profile) {
          setProfile(data.profile);
          setCurrency(data.profile.currency_preference === "ZAR" ? "ZAR" : "USD");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === "invoices" && !invoicesState.loaded) {
      void fetch("/api/billing/invoices", { cache: "no-store" })
        .then(r => r.json())
        .then(data => setInvoicesState({
          loaded: true,
          available: Boolean(data.available),
          reason: data.reason,
          invoices: Array.isArray(data.invoices) ? data.invoices : [],
        }))
        .catch(() => setInvoicesState({ loaded: true, available: false, reason: "Could not reach billing service.", invoices: [] }));
    }
    if (tab === "usage" && !usageData) {
      void fetch("/api/billing/usage", { cache: "no-store" })
        .then(r => r.json())
        .then(data => {
          if (Array.isArray(data.monthly)) setUsageData(data);
        })
        .catch(() => {});
    }
  }, [tab, invoicesState.loaded, usageData]);

  async function saveBillingProfile(nextCurrency?: CurrencyPreference) {
    setProfileStatus("Saving billing details…");
    try {
      const payload = { ...profile, currency_preference: nextCurrency ?? profile.currency_preference };
      const res = await fetch("/api/billing/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save billing details.");
      setProfile(data.profile);
      setProfileStatus("Billing organisation details saved.");
    } catch (cause) {
      setProfileStatus(cause instanceof Error ? cause.message : "Could not save billing details.");
    }
  }

  const maxMonthlyRender = Math.max(1, ...(usageData?.monthly.map(m => m.renderMinutes) ?? [1]));
  const fieldCls = "h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-[12.5px] text-[#fbf9fc] placeholder:text-[#7f7682] focus:border-[#ff5468]/60 focus:outline-none";

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* Navigation tabs */}
      <nav className="flex w-max max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.10] bg-gradient-to-br from-white/[0.09] via-white/[0.03] to-white/[0.02] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        {TABS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
              tab === item.id
                ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-6px_#e0203a]"
                : "text-[#b3aab6] hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Active alert strip */}
      <TrialOfferBanner variant="billing" />

      {activeAlerts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[#ff5468]/45 bg-[#ff5468]/10 px-4 py-3 text-[12px] text-[#ff8a97] backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Approaching plan allowance: {activeAlerts.map(a => `${a.label} (${a.pct}%)`).join(", ")}.</span>
          </div>
          <button type="button" onClick={() => setTab("plans")} className="font-medium text-white hover:underline cursor-pointer">View Plans →</button>
        </div>
      )}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-4">
          <section className="grid gap-3.5 md:grid-cols-3">
            <div className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
              <div className="flex items-center justify-between text-[12px] text-[#b3aab6]">
                <span>Storage Used (Media + Exports)</span>
                <HardDrive className="h-4 w-4 text-[#ff5468]" />
              </div>
              <div className="mt-2 font-mono text-[22px] font-semibold text-[#fbf9fc] tabular-nums">{formatBytes(metrics.totalBytes)}</div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.09]">
                <div className={`h-full rounded-full ${meters[0].alert ? "bg-gradient-to-r from-[#ff5468] to-[#c4122f]" : "bg-gradient-to-r from-[#34d373] to-[#1aa352]"}`} style={{ width: `${Math.max(2, meters[0].pct)}%` }} />
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-[#9a909e]">
                {meters[0].pct}% of {formatBytes(activePlan.limits.storageBytes)} ({activePlan.name})
              </div>
            </div>

            <div className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
              <div className="flex items-center justify-between text-[12px] text-[#b3aab6]">
                <span>Active Projects & Seats</span>
                <Layers className="h-4 w-4 text-[#b3aab6]" />
              </div>
              <div className="mt-2 font-mono text-[22px] font-semibold text-[#fbf9fc] tabular-nums">
                {metrics.projectCount}
                <span className="ml-1.5 text-[13px] font-normal text-[#9a909e]">/ {activePlan.limits.maxProjects ?? "∞"}</span>
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-[#9a909e]">
                Max export: {activePlan.limits.maxExportResolution.toUpperCase()} · {seatInfo.totalCommitted}/{seatInfo.seatLimit} seats
              </div>
            </div>

            <div className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
              <div className="flex items-center justify-between text-[12px] text-[#b3aab6]">
                <span>Monthly Metered Activity</span>
                <Video className="h-4 w-4 text-[#b3aab6]" />
              </div>
              <div className="mt-2 font-mono text-[22px] font-semibold text-[#fbf9fc] tabular-nums">{metrics.renderMinutesUsed} min</div>
              <div className="mt-2 font-mono text-[10.5px] text-[#9a909e]">
                {metrics.completedRenders}/{metrics.totalJobs} renders · {metrics.transcriptionMinutesUsed} transc min · {metrics.shortsGeneratedUsed} Shorts
              </div>
            </div>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#71717a]">Current Subscription</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[18px] font-semibold text-[#f5f5f7]">
                <span>{activePlan.name} Plan</span>
                <PlanBadge tier={currentTier} isTrial={isTrialActive} />
              </div>
              <div className="mt-1 text-[12px] text-[#71717a]">
                {isTrialActive && activeTrial
                  ? `Active free trial · Expires ${new Date(activeTrial.expiresAt).toLocaleDateString()} (no automatic charge).`
                  : subscriptionIsActive && periodEnd
                    ? `Renews / ends ${new Date(periodEnd).toLocaleDateString()}`
                    : "Manage plans, seats, invoices and tax details across the tabs above."}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <BillingPortalButton enabled={portalEnabled} />
              <button type="button" onClick={() => setTab("plans")} className="h-8 rounded-md bg-[#d11a2a] px-3.5 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Compare Plans</button>
            </div>
          </section>
        </div>
      )}

      {/* PLANS & SUBSCRIPTIONS */}
      {tab === "plans" && (
        <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[14.5px] font-semibold text-[#f5f5f7]">Subscription Tiers</h2>
              <p className="text-[11.5px] text-[#71717a]">
                {currency === "ZAR" && !zarPriceConfigured
                  ? "ZAR checkout requires configured Stripe ZAR price IDs. No exchange rate is estimated."
                  : "Managed securely via Stripe subscriptions and server-verified webhooks."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
                {(["USD", "ZAR"] as const).map(code => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setCurrency(code);
                      setProfile(p => ({ ...p, currency_preference: code }));
                    }}
                    className={`rounded px-2.5 py-1 font-mono cursor-pointer ${currency === code ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#71717a] hover:text-white"}`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <BillingPortalButton enabled={portalEnabled} />
            </div>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-4">
            {Object.values(ENTITLEMENTS).map(plan => {
              const isCurrent = plan.id === currentTier;
              const pricing = formatPlanPricing(plan.id, currency, zarPriceConfigured);
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-md border p-4 ${
                    isCurrent ? "border-[#ff3746]/50 bg-[rgba(8,8,12,0.68)]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#f5f5f7]">{plan.name}</span>
                      {isCurrent && (
                        <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold text-white ${isTrialActive ? "bg-[rgba(48,209,88,0.16)]" : "bg-[#d11a2a]"}`}>
                          {isTrialActive ? "CURRENT TRIAL" : "CURRENT"}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-mono text-[20px] font-semibold text-white">
                      {pricing.display}
                      {currency === "USD" && plan.monthlyUsd > 0 && <span className="text-[11px] font-normal text-[#71717a]"> / mo</span>}
                    </div>
                    <p className="mt-1 text-[10.5px] text-[#71717a]">{pricing.note}</p>
                    <p className="mt-2 text-[11.5px] text-[#a1a1aa]">{plan.tagline}</p>

                    <ul className="mt-4 space-y-1.5 border-t border-white/[0.09] pt-3 text-[11.5px] text-[#f5f5f7]">
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#a1a1aa]" />{plan.limits.maxProjects ? `${plan.limits.maxProjects} projects` : "Unlimited projects"}</li>
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#a1a1aa]" />{formatBytes(plan.limits.storageBytes)} private storage</li>
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#a1a1aa]" />Up to {plan.limits.maxExportResolution.toUpperCase()} exports</li>
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#a1a1aa]" />{plan.limits.renderMinutesPerMonth} render min / mo</li>
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#a1a1aa]" />{plan.limits.teamSeats} team seat{plan.limits.teamSeats === 1 ? "" : "s"}</li>
                    </ul>
                  </div>

                  <UpgradeButton
                    tier={plan.id}
                    planName={plan.name}
                    isCurrent={isCurrent && !isTrialActive}
                    stripeConfigured={stripeConfigured}
                    hasActiveSubscription={subscriptionStatus === "active"}
                    checkoutDisabledReason={currency === "ZAR" && !zarPriceConfigured && plan.id !== "starter" ? "ZAR quote billing only" : undefined}
                  />
                </div>
              );
            })}
          </div>

          {/* Complete Feature-by-Plan Matrix */}
          <div className="mt-6 overflow-x-auto rounded-md border border-white/[0.09]">
            <table className="w-full min-w-[760px] text-left text-[12px]">
              <thead className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Section</th>
                  <th className="px-3 py-2.5 font-medium">Feature</th>
                  <th className="px-3 py-2.5 font-medium">Starter (Free)</th>
                  <th className="px-3 py-2.5 font-medium">Creator ($29)</th>
                  <th className="px-3 py-2.5 font-medium">Professional ($79)</th>
                  <th className="px-3 py-2.5 font-medium">Studio ($199)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {FEATURE_PLAN_MATRIX.map(row => (
                  <tr key={row.id} className="hover:bg-[rgba(8,8,12,0.68)]">
                    <td className="px-4 py-2 text-[#a1a1aa]">{row.group}</td>
                    <td className="px-3 py-2 font-medium text-[#f5f5f7]">
                      <Link href={row.href} className="hover:underline">{row.feature}</Link>
                    </td>
                    <td className={`px-3 py-2 ${row.starter === "Locked" ? "text-[#71717a]" : "text-[#f5f5f7]"}`}>{row.starter}</td>
                    <td className={`px-3 py-2 ${row.creator === "Locked" ? "text-[#71717a]" : "text-[#f5f5f7]"}`}>{row.creator}</td>
                    <td className={`px-3 py-2 ${row.professional === "Locked" ? "text-[#71717a]" : "text-[#f5f5f7]"}`}>{row.professional}</td>
                    <td className="px-3 py-2 text-white">{row.studio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PAYMENT & PORTAL */}
      {tab === "payment" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-[#f5f5f7]" /><h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Payment Methods & Subscription Portal</h3></div>
          <p className="text-[12.5px] text-[#a1a1aa]">DRIX STUDIO never stores card numbers or payment credentials. Update cards, switch plans, download receipts or cancel directly inside the hosted Stripe Billing Portal.</p>
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
            <div className="flex-1 text-[12px] text-[#f5f5f7]">
              {hasStripeCustomer
                ? "Your account has an active Stripe customer profile linked."
                : "No Stripe billing customer record exists yet. Start a paid plan to create one."}
            </div>
            <BillingPortalButton enabled={portalEnabled} />
          </div>
        </section>
      )}

      {/* INVOICES & HISTORY */}
      {tab === "invoices" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-[#f5f5f7]" /><h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Invoices & Payment History</h3></div>
          {!invoicesState.loaded ? (
            <p className="text-[12px] text-[#71717a]">Retrieving billing records…</p>
          ) : !invoicesState.available ? (
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4 text-[12px] text-[#a1a1aa]">{invoicesState.reason || "Invoices are unavailable."}</div>
          ) : invoicesState.invoices.length === 0 ? (
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5 text-[12px] text-[#a1a1aa]">{invoicesState.reason || "No invoices issued yet for this account."}</div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-white/[0.09]">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Invoice</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Amount Paid</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium">Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {invoicesState.invoices.map(inv => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-mono text-[#f5f5f7]">{inv.number}</td>
                      <td className="px-4 py-2.5 text-[#a1a1aa]">{new Date(inv.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-2.5 font-mono text-[#f5f5f7]">{inv.currency} {(inv.amountPaidCents / 100).toFixed(2)}</td>
                      <td className="px-4 py-2.5"><span className="rounded border border-white/[0.09] px-2 py-0.5 font-mono text-[10px] uppercase text-[#f5f5f7]">{inv.status}</span></td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          {inv.hostedInvoiceUrl && <a href={inv.hostedInvoiceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#f5f5f7] hover:text-white">View <ExternalLink className="h-3 w-3" /></a>}
                          {inv.invoicePdfUrl && <a href={inv.invoicePdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#f5f5f7] hover:text-white"><FileText className="h-3 w-3" /> PDF</a>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* USAGE ANALYTICS */}
      {tab === "usage" && (
        <div className="space-y-4">
          <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
            <h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Monthly Render Minutes Trend</h3>
            <p className="mt-0.5 text-[11.5px] text-[#71717a]">Derived directly from recorded `usage_records` over the last 6 months.</p>
            {usageData ? (
              <div className="mt-5 flex h-40 items-end gap-3 border-b border-white/[0.08] pb-2">
                {usageData.monthly.map(bucket => (
                  <div key={bucket.monthKey} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="font-mono text-[10px] text-[#a1a1aa]">{bucket.renderMinutes}m</span>
                    <div className="w-full max-w-[54px] rounded-t-sm bg-white/[0.11]" style={{ height: `${Math.max(4, Math.round((bucket.renderMinutes / maxMonthlyRender) * 110))}px` }} />
                    <span className="font-mono text-[10px] text-[#71717a]">{bucket.monthKey.slice(5)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[12px] text-[#71717a]">Loading usage history…</p>
            )}
          </section>

          <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
            <h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Project-Level Attribution</h3>
            <div className="mt-3 overflow-x-auto rounded-md border border-white/[0.09]">
              <table className="w-full min-w-[600px] text-left text-[12px]">
                <thead className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Project</th>
                    <th className="px-4 py-2.5 font-medium">Storage</th>
                    <th className="px-4 py-2.5 font-medium">Renders</th>
                    <th className="px-4 py-2.5 font-medium">Render Min</th>
                    <th className="px-4 py-2.5 font-medium">Shorts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {(usageData?.projects ?? []).map(p => (
                    <tr key={p.projectId}>
                      <td className="px-4 py-2.5 text-[#f5f5f7]">{p.projectName}</td>
                      <td className="px-4 py-2.5 font-mono text-[#a1a1aa]">{formatBytes(p.storageBytes)}</td>
                      <td className="px-4 py-2.5 font-mono text-[#a1a1aa]">{p.completedRenders}/{p.renderJobs}</td>
                      <td className="px-4 py-2.5 font-mono text-[#a1a1aa]">{p.renderMinutes}</td>
                      <td className="px-4 py-2.5 font-mono text-[#a1a1aa]">{p.shorts}</td>
                    </tr>
                  ))}
                  {usageData && usageData.projects.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-5 text-[#71717a]">No project usage recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TEAM & SEATS */}
      {tab === "seats" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><Users className="h-4 w-4 text-[#f5f5f7]" /><h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Team Billing & Seat Allocation</h3></div>
            <Link href="/team" className="inline-flex h-8 items-center rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7]">Manage Team →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[11px] uppercase text-[#71717a]">Active Members</div><div className="mt-1 font-mono text-[22px] text-white">{seatInfo.activeSeats}</div></div>
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[11px] uppercase text-[#71717a]">Pending Invitations</div><div className="mt-1 font-mono text-[22px] text-white">{seatInfo.pendingInvites}</div></div>
            <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[11px] uppercase text-[#71717a]">Remaining Allowance</div><div className="mt-1 font-mono text-[22px] text-white">{seatInfo.remainingSeats} / {seatInfo.seatLimit}</div></div>
          </div>
          <p className="text-[12px] text-[#a1a1aa]">{seatInfo.message}</p>
          <p className="text-[11.5px] text-[#71717a]">Personal subscriptions apply to projects you own. Removing a member or downgrading a plan never deletes existing project files.</p>
        </section>
      )}

      {/* ORGANISATION & TAX */}
      {tab === "org" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Billing Organisation & Tax Details</h3>
          {profileMigrationPending && (
            <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3.5 py-2.5 text-[12px] text-[#ffd60a]">
              Billing organisation details are temporarily unavailable. Please try again later.
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">Legal Company / Studio Name</span><input value={profile.company_name} onChange={e => setProfile({ ...profile, company_name: e.target.value })} className={fieldCls} /></label>
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">Billing Email</span><input type="email" value={profile.billing_email} onChange={e => setProfile({ ...profile, billing_email: e.target.value })} className={fieldCls} /></label>
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">VAT / Tax Registration ID</span><input value={profile.tax_id} onChange={e => setProfile({ ...profile, tax_id: e.target.value })} className={fieldCls} /></label>
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">Country Code (ISO)</span><input value={profile.country_code} maxLength={3} onChange={e => setProfile({ ...profile, country_code: e.target.value.toUpperCase() })} className={`${fieldCls} font-mono`} /></label>
            <label className="space-y-1.5 sm:col-span-2"><span className="text-[12px] text-[#a1a1aa]">Street Address</span><input value={profile.address_line1} onChange={e => setProfile({ ...profile, address_line1: e.target.value })} className={fieldCls} /></label>
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">City</span><input value={profile.city} onChange={e => setProfile({ ...profile, city: e.target.value })} className={fieldCls} /></label>
            <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">Postal Code</span><input value={profile.postal_code} onChange={e => setProfile({ ...profile, postal_code: e.target.value })} className={fieldCls} /></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.09] pt-4">
            <span className="text-[12px] text-[#a1a1aa]">{profileStatus || "Tax amounts are calculated strictly by Stripe during checkout."}</span>
            <button type="button" onClick={() => void saveBillingProfile()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Billing Details</button>
          </div>
        </section>
      )}

      {/* LIMITS & ALERTS */}
      {tab === "alerts" && (
        <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
          <h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">Usage Limits & Warning Thresholds</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-[12px] text-[#a1a1aa]">Monthly Meter Alert Threshold (%)</span>
              <input type="number" min={10} max={100} value={profile.monthly_alert_pct} onChange={e => setProfile({ ...profile, monthly_alert_pct: Number(e.target.value) })} className={fieldCls} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[12px] text-[#a1a1aa]">Storage Capacity Alert Threshold (%)</span>
              <input type="number" min={10} max={100} value={profile.storage_alert_pct} onChange={e => setProfile({ ...profile, storage_alert_pct: Number(e.target.value) })} className={fieldCls} />
            </label>
          </div>
          <div className="space-y-2 border-t border-white/[0.09] pt-4">
            {meters.map(m => (
              <div key={m.id} className="space-y-1 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-4 py-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#f5f5f7]">{m.label}</span>
                  <span className={`font-mono ${m.alert ? "text-[#ff453a]" : "text-[#a1a1aa]"}`}>{m.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[rgba(18,18,24,0.58)]">
                  <div className={`h-full ${m.alert ? "bg-[#d11a2a]" : "bg-white/[0.11]"}`} style={{ width: `${Math.max(2, m.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => void saveBillingProfile()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Thresholds</button>
          </div>
        </section>
      )}
    </div>
  );
}
