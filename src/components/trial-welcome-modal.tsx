"use client";

import Link from "next/link";
import { Check, ArrowRight, X } from "lucide-react";
import { ENTITLEMENTS, type PlanTier } from "@/lib/entitlements";
import { formatBytes } from "@/lib/timecode";

const QUICK_STARTS: Record<Exclude<PlanTier, "starter">, ReadonlyArray<{ step: string; title: string; desc: string; href: string }>> = {
  creator: [
    { step: "01", title: "Export up to 1440p", desc: "Open Video Editor and select 1440p QHD delivery.", href: "/editor" },
    { step: "02", title: "Launch Shorts Factory", desc: "Generate up to 50 short-form exports this month.", href: "/shorts" },
    { step: "03", title: "Multi-cam Podcast Studio", desc: "Switch angles and cut episodes directly from transcripts.", href: "/podcast" },
    { step: "04", title: "Connect LAN Mixer & Live", desc: "Use up to 4 live cameras and 2 simultaneous streams.", href: "/live" },
  ],
  professional: [
    { step: "01", title: "Master in 4K UHD", desc: "Priority rendering with 1,200 cloud render minutes.", href: "/editor" },
    { step: "02", title: "Client Delivery Packages", desc: "Bundle masters, stems and subtitles with expiring links.", href: "/delivery" },
    { step: "03", title: "Living Brand Book", desc: "Organise brand kits, checks and shareable guidelines.", href: "/brand" },
    { step: "04", title: "Collaborate with 5 seats", desc: "Invite editors and reviewers into your workspace.", href: "/team" },
  ],
  studio: [
    { step: "01", title: "2 TB Studio Storage", desc: "Unlimited projects with 5,000 render minutes per month.", href: "/media" },
    { step: "02", title: "Custom Roles & Governance", desc: "Configure granular team permissions across 25 seats.", href: "/team" },
    { step: "03", title: "12-Camera Live Production", desc: "Stream simultaneously to up to 8 RTMP destinations.", href: "/live" },
    { step: "04", title: "Client Review & Delivery", desc: "Password-protected share links and approval sign-offs.", href: "/delivery" },
  ],
};

export function TrialWelcomeModal({
  tier,
  expiresAt,
  onClose,
}: {
  tier: Exclude<PlanTier, "starter">;
  expiresAt: string;
  onClose: () => void;
}) {
  const plan = ENTITLEMENTS[tier];
  const starts = QUICK_STARTS[tier];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={`Welcome to ${plan.name}`}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-6 sm:p-7 text-[#f5f5f7]">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <span className="inline-flex rounded border border-[#30d158]/35 bg-[rgba(8,8,12,0.68)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#30d158]">
              Trial Activated · Ends {new Date(expiresAt).toLocaleDateString()}
            </span>
            <h2 className="mt-2.5 text-[22px] font-semibold tracking-tight text-white">
              Welcome to DRIX STUDIO {plan.name}
            </h2>
            <p className="mt-1 text-[12.5px] text-[#a1a1aa]">
              Your account now has full {plan.name} access. No card is stored and no automatic charge occurs when your trial ends.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close welcome dialog" className="text-[#71717a] hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3">
            <div className="text-[10px] text-[#a1a1aa]">Storage</div>
            <div className="mt-1 text-[14px] font-semibold text-white">{formatBytes(plan.limits.storageBytes)}</div>
          </div>
          <div className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3">
            <div className="text-[10px] text-[#a1a1aa]">Max Export</div>
            <div className="mt-1 text-[14px] font-semibold text-white">{plan.limits.maxExportResolution.toUpperCase()}</div>
          </div>
          <div className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3">
            <div className="text-[10px] text-[#a1a1aa]">Live Cameras</div>
            <div className="mt-1 text-[14px] font-semibold text-white">Up to {plan.limits.maxLiveCameras}</div>
          </div>
          <div className="rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3">
            <div className="text-[10px] text-[#a1a1aa]">Team Seats</div>
            <div className="mt-1 text-[14px] font-semibold text-white">{plan.limits.teamSeats}</div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#a1a1aa]">Where to start</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {starts.map(item => (
              <Link
                key={item.step}
                href={item.href}
                onClick={onClose}
                className="group rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3.5 transition-colors hover:border-[#ff3746]/45 hover:bg-[rgba(18,18,24,0.58)]"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#ff453a]">
                  <span>{item.step}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#71717a] group-hover:text-white" />
                </div>
                <div className="mt-1.5 text-[13px] font-semibold text-white">{item.title}</div>
                <p className="mt-0.5 text-[11.5px] text-[#a1a1aa]">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#30d158]">
            <Check className="h-3.5 w-3.5" /> Active trial now shown on Billing &amp; Usage
          </span>
          <div className="flex items-center gap-2">
            <Link href="/billing" onClick={onClose} className="inline-flex h-9 items-center rounded-md border border-white/[0.08] px-3.5 text-[12px] text-[#f5f5f7] hover:text-white">
              View Billing
            </Link>
            <button type="button" onClick={onClose} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
              Enter Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
