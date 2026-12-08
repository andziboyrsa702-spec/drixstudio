import { Check, CreditCard, HardDrive, Layers, Video } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { ENTITLEMENTS, getEntitlements, type PlanTier } from "@/lib/entitlements";
import { formatBytes } from "@/lib/timecode";

export default async function BillingPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: projects }, { data: media }, { data: jobs }] = await Promise.all([
    supabase.from("projects").select("id"),
    supabase.from("media_assets").select("size_bytes"),
    supabase.from("render_jobs").select("id, status, output_size_bytes")
  ]);

  const currentTier: PlanTier = "starter";
  const activePlan = getEntitlements(currentTier);

  const projectCount = projects?.length ?? 0;
  const mediaBytes = (media ?? []).reduce((sum, m) => sum + (m.size_bytes ?? 0), 0);
  const exportBytes = (jobs ?? []).reduce((sum, j) => sum + (j.output_size_bytes ?? 0), 0);
  const totalBytes = mediaBytes + exportBytes;
  const storagePct = Math.min(100, Math.round((totalBytes / activePlan.limits.storageBytes) * 100));
  const completedRenders = (jobs ?? []).filter(j => j.status === "succeeded").length;

  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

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
          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8d96a5]">
              <span>Storage Used (Media + Exports)</span>
              <HardDrive className="h-4 w-4 text-[#e0a130]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#eceef2]">
              {formatBytes(totalBytes)}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[1px] bg-[#1d2129]">
              <div className="h-full bg-[#e0a130]" style={{ width: `${Math.max(2, storagePct)}%` }} />
            </div>
            <div className="mt-1.5 font-mono text-[10px] text-[#767f90]">
              {storagePct}% of {formatBytes(activePlan.limits.storageBytes)} ({activePlan.name} tier)
            </div>
          </div>

          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8d96a5]">
              <span>Active Projects</span>
              <Layers className="h-4 w-4 text-[#5e96cc]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#eceef2]">
              {projectCount}
              <span className="ml-1.5 text-[13px] font-normal text-[#767f90]">
                / {activePlan.limits.maxProjects ?? "∞"}
              </span>
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#767f90]">
              Max export resolution: {activePlan.limits.maxExportResolution.toUpperCase()}
            </div>
          </div>

          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8d96a5]">
              <span>FFmpeg Render Jobs</span>
              <Video className="h-4 w-4 text-[#3fc194]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#eceef2]">
              {jobs?.length ?? 0}
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#767f90]">
              {completedRenders} completed · {activePlan.limits.renderMinutesPerMonth} min/mo allowance
            </div>
          </div>
        </section>

        {/* Central Entitlements Tier Comparison */}
        <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-[#eceef2]">
                DRIX STUDIO Subscription Tiers
              </h2>
              <p className="text-[11.5px] text-[#7c8494]">
                Managed via central entitlement definitions (`src/lib/entitlements.ts`)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#2c323e] bg-[#16191e] px-2.5 py-1 font-mono text-[10px] text-[#9aa2b1]">
              <CreditCard className="h-3.5 w-3.5 text-[#e0a130]" />
              {stripeConfigured
                ? "STRIPE CHECKOUT CONNECTED"
                : "SET STRIPE_SECRET_KEY TO ENABLE CHECKOUT"}
            </span>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-4">
            {Object.values(ENTITLEMENTS).map(plan => {
              const isCurrent = plan.id === currentTier;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-[4px] border p-4 ${
                    isCurrent
                      ? "border-[#e0a130] bg-[#171613]"
                      : "border-[#252a33] bg-[#14171c]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#eceef2]">{plan.name}</span>
                      {isCurrent && (
                        <span className="rounded-[2px] bg-[#e0a130] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#0b0c0e]">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f4f8]">
                      ${plan.monthlyUsd}
                      <span className="text-[11px] font-normal text-[#7c8494]"> / mo</span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-[#8d96a5]">{plan.tagline}</p>

                    <ul className="mt-4 space-y-1.5 border-t border-[#222730] pt-3 text-[11.5px] text-[#c7cdd8]">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#3fc194]" />
                        {plan.limits.maxProjects ? `${plan.limits.maxProjects} projects` : "Unlimited projects"}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#3fc194]" />
                        {formatBytes(plan.limits.storageBytes)} private storage
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#3fc194]" />
                        Up to {plan.limits.maxExportResolution.toUpperCase()} exports
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#3fc194]" />
                        {plan.limits.renderMinutesPerMonth} render min / mo
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#3fc194]" />
                        {plan.limits.teamSeats} team seat{plan.limits.teamSeats === 1 ? "" : "s"}
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || !stripeConfigured}
                    className={`mt-5 h-8 w-full rounded-[3px] text-[11.5px] font-semibold ${
                      isCurrent
                        ? "border border-[#343b49] bg-[#1c2028] text-[#8d96a5]"
                        : "border border-[#343b49] bg-[#1c2028] text-[#dce0e8] disabled:opacity-50"
                    }`}
                  >
                    {isCurrent
                      ? "Active Plan"
                      : stripeConfigured
                        ? `Upgrade to ${plan.name}`
                        : "Configure Stripe to Upgrade"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
