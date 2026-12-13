import { Check, CreditCard, HardDrive, Layers, Video } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ENTITLEMENTS, getEntitlements, type PlanTier } from "@/lib/entitlements";
import { formatBytes } from "@/lib/timecode";
import { UpgradeButton } from "./upgrade-button";
import { BillingPortalButton } from "./portal-button";

export default async function BillingPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [{ data: projects }, { data: media }, { data: jobs }, { data: subscription }, { data: usage }] = await Promise.all([
    supabase.from("projects").select("id").eq("owner_id", user.id),
    supabase.from("media_assets").select("size_bytes, project_id"),
    supabase.from("render_jobs").select("id, project_id, status, output_size_bytes"),
    supabase.from("subscriptions").select("plan_tier, status, stripe_customer_id, current_period_end").eq("user_id", user.id).maybeSingle(),
    supabase.from("usage_records").select("metric, quantity").eq("user_id", user.id).gte("created_at", monthStart.toISOString())
  ]);

  const subscriptionIsActive = subscription?.status === "active" || subscription?.status === "trialing";
  const allowedTiers: PlanTier[] = ["starter", "creator", "professional", "studio"];
  const storedTier = allowedTiers.includes(subscription?.plan_tier as PlanTier)
    ? subscription?.plan_tier as PlanTier
    : "starter";
  const currentTier: PlanTier = subscriptionIsActive ? storedTier : "starter";
  const activePlan = getEntitlements(currentTier);

  const ownedProjectIds = new Set((projects ?? []).map(project => project.id));
  const projectCount = ownedProjectIds.size;
  const mediaBytes = (media ?? []).filter(item => ownedProjectIds.has(item.project_id)).reduce((sum, item) => sum + (item.size_bytes ?? 0), 0);
  const ownedJobs = (jobs ?? []).filter(job => ownedProjectIds.has(job.project_id));
  const exportBytes = ownedJobs.reduce((sum, job) => sum + (job.output_size_bytes ?? 0), 0);
  const totalBytes = mediaBytes + exportBytes;
  const storagePct = Math.min(100, Math.round((totalBytes / activePlan.limits.storageBytes) * 100));
  const completedRenders = ownedJobs.filter(job => job.status === "succeeded").length;
  const renderSecondsUsed = (usage ?? []).filter(item => item.metric === "render_seconds").reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
  const transcriptionSecondsUsed = (usage ?? []).filter(item => item.metric === "transcription_seconds").reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
  const shortsGeneratedUsed = (usage ?? []).filter(item => item.metric === "short_generated").reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);

  const stripeConfigured = Boolean(
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.STRIPE_PRICE_ID_CREATOR &&
    process.env.STRIPE_PRICE_ID_PROFESSIONAL &&
    process.env.STRIPE_PRICE_ID_STUDIO &&
    (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  );

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Billing & Usage"
      sectionSubtitle="Real storage consumption, render volume and central subscription entitlements"
    >
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* Real Usage Telemetry */}
        <section className="grid gap-3.5 md:grid-cols-3">
          <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span>Storage Used (Media + Exports)</span>
              <HardDrive className="h-4 w-4 text-[#f2f2f2]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f2f2]">
              {formatBytes(totalBytes)}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[1px] bg-[#2a3140]">
              <div className="h-full bg-[#f2f2f2]" style={{ width: `${Math.max(2, storagePct)}%` }} />
            </div>
            <div className="mt-1.5 font-mono text-[10px] text-[#707070]">
              {storagePct}% of {formatBytes(activePlan.limits.storageBytes)} ({activePlan.name} tier)
            </div>
          </div>

          <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span>Active Projects</span>
              <Layers className="h-4 w-4 text-[#a1a1a1]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f2f2]">
              {projectCount}
              <span className="ml-1.5 text-[13px] font-normal text-[#707070]">
                / {activePlan.limits.maxProjects ?? "∞"}
              </span>
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#707070]">
              Max export resolution: {activePlan.limits.maxExportResolution.toUpperCase()}
            </div>
          </div>

          <div className="rounded-md border border-[#2a313f] bg-[#1b2028] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span>FFmpeg Render Jobs</span>
              <Video className="h-4 w-4 text-[#a1a1a1]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f2f2]">
              {ownedJobs.length}
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#707070]">
              {completedRenders} completed · {Math.ceil(renderSecondsUsed / 60)} / {activePlan.limits.renderMinutesPerMonth} render min used this month
            </div>
            <div className="mt-1 font-mono text-[10px] text-[#707070]">
              {Math.ceil(transcriptionSecondsUsed / 60)} / {activePlan.limits.transcriptionMinutesPerMonth} transcription min used
            </div>
            <div className="mt-1 font-mono text-[10px] text-[#707070]">
              {shortsGeneratedUsed} / {activePlan.limits.shortsPerMonth} Shorts generated
            </div>
          </div>
        </section>

        {/* Central Entitlements Tier Comparison */}
        <section className="rounded-md border border-[#2a313f] bg-[#1b2028] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-[#f2f2f2]">
                DRIX STUDIO Subscription Tiers
              </h2>
              <p className="text-[11.5px] text-[#7a7a7a]">
                Managed via central entitlement definitions (`src/lib/entitlements.ts`)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded border border-[#374053] bg-[#222834] px-2.5 py-1 font-mono text-[10px] text-[#9a9a9a]">
              <CreditCard className="h-3.5 w-3.5 text-[#f2f2f2]" />
              {stripeConfigured
                ? "STRIPE BILLING CONFIGURED"
                : "BILLING SETUP INCOMPLETE"}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {subscriptionIsActive && subscription?.current_period_end && (
                <span className="text-[10px] text-[#8a8a8a]">
                  Renews / ends {new Date(subscription.current_period_end).toLocaleDateString()}
                </span>
              )}
              <BillingPortalButton enabled={Boolean(process.env.STRIPE_SECRET_KEY && subscription?.stripe_customer_id)} />
            </div>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-4">
            {Object.values(ENTITLEMENTS).map(plan => {
              const isCurrent = plan.id === currentTier;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-md border p-4 ${
                    isCurrent
                      ? "border-[#3b82f6] bg-[#272e3c]"
                      : "border-[#2c3442] bg-[#202530]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#f2f2f2]">{plan.name}</span>
                      {isCurrent && (
                        <span className="rounded bg-[#2563eb] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white hover:bg-[#3b82f6]">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-mono text-[22px] font-semibold text-[#ffffff]">
                      ${plan.monthlyUsd}
                      <span className="text-[11px] font-normal text-[#7a7a7a]"> / mo</span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-[#8a8a8a]">{plan.tagline}</p>

                    <ul className="mt-4 space-y-1.5 border-t border-[#2a313f] pt-3 text-[11.5px] text-[#c8c8c8]">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#a1a1a1]" />
                        {plan.limits.maxProjects ? `${plan.limits.maxProjects} projects` : "Unlimited projects"}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#a1a1a1]" />
                        {formatBytes(plan.limits.storageBytes)} private storage
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#a1a1a1]" />
                        Up to {plan.limits.maxExportResolution.toUpperCase()} exports
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#a1a1a1]" />
                        {plan.limits.renderMinutesPerMonth} render min / mo
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#a1a1a1]" />
                        {plan.limits.teamSeats} team seat{plan.limits.teamSeats === 1 ? "" : "s"}
                      </li>
                    </ul>
                  </div>

                  <UpgradeButton
                    tier={plan.id}
                    planName={plan.name}
                    isCurrent={isCurrent}
                    stripeConfigured={stripeConfigured} hasActiveSubscription={subscriptionIsActive}
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
