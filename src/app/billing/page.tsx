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
          <div className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span>Storage Used (Media + Exports)</span>
              <HardDrive className="h-4 w-4 text-[#f2f2f2]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f2f2]">
              {formatBytes(totalBytes)}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[1px] bg-[#1e1e1e]">
              <div className="h-full bg-[#f2f2f2]" style={{ width: `${Math.max(2, storagePct)}%` }} />
            </div>
            <div className="mt-1.5 font-mono text-[10px] text-[#707070]">
              {storagePct}% of {formatBytes(activePlan.limits.storageBytes)} ({activePlan.name} tier)
            </div>
          </div>

          <div className="rounded-xl border border-[#222222] bg-[#121212] p-4">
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

          <div className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span>FFmpeg Render Jobs</span>
              <Video className="h-4 w-4 text-[#a1a1a1]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold text-[#f2f2f2]">
              {jobs?.length ?? 0}
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#707070]">
              {completedRenders} completed · {activePlan.limits.renderMinutesPerMonth} min/mo allowance
            </div>
          </div>
        </section>

        {/* Central Entitlements Tier Comparison */}
        <section className="rounded-xl border border-[#222222] bg-[#121212] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-[#f2f2f2]">
                DRIX STUDIO Subscription Tiers
              </h2>
              <p className="text-[11.5px] text-[#7a7a7a]">
                Managed via central entitlement definitions (`src/lib/entitlements.ts`)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded border border-[#2c2c2c] bg-[#181818] px-2.5 py-1 font-mono text-[10px] text-[#9a9a9a]">
              <CreditCard className="h-3.5 w-3.5 text-[#f2f2f2]" />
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
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isCurrent
                      ? "border-[#f2f2f2] bg-[#1c1c1c]"
                      : "border-[#242424] bg-[#161616]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#f2f2f2]">{plan.name}</span>
                      {isCurrent && (
                        <span className="rounded bg-[#f2f2f2] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#0a0a0a]">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-mono text-[22px] font-semibold text-[#ffffff]">
                      ${plan.monthlyUsd}
                      <span className="text-[11px] font-normal text-[#7a7a7a]"> / mo</span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-[#8a8a8a]">{plan.tagline}</p>

                    <ul className="mt-4 space-y-1.5 border-t border-[#222222] pt-3 text-[11.5px] text-[#c8c8c8]">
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

                  <button
                    type="button"
                    disabled={isCurrent || !stripeConfigured}
                    className={`mt-5 h-8 w-full rounded-md text-[11.5px] font-semibold ${
                      isCurrent
                        ? "border border-[#363636] bg-[#222222] text-[#8a8a8a]"
                        : "border border-[#363636] bg-[#222222] text-[#dedede] disabled:opacity-50"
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
