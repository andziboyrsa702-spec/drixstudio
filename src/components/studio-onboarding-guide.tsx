"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

const STORAGE_KEY_PREFIX = "drix_studio_onboarding_v1:";

const STEPS = [
  {
    num: "01",
    title: "Create your first project",
    section: "Projects",
    href: "/projects",
    summary: "Start by creating a project and choosing your target aspect ratio, resolution and frame rate.",
    tips: [
      "Every video edit, podcast session and short shares this project container.",
      "Starter supports 5 projects and up to 1080p HD exports; upgrade anytime for 1440p or 4K UHD.",
    ],
  },
  {
    num: "02",
    title: "Import media & audio assets",
    section: "Media Library",
    href: "/media",
    summary: "Upload footage, voice recordings, music stems and transparent brand logos into private project storage.",
    tips: [
      "All project files stay private with signed expiring links.",
      "Check your remaining storage allowance anytime under Billing & Usage.",
    ],
  },
  {
    num: "03",
    title: "Edit & export on the timeline",
    section: "Video Editor",
    href: "/editor",
    summary: "Arrange clips across video and audio tracks, add captions, adjust color, and queue finished MP4 exports.",
    tips: [
      "Use Ctrl+K anywhere to jump between tools instantly.",
      "Keyboard shortcuts trim, split and scrub directly on the timeline.",
    ],
  },
  {
    num: "04",
    title: "Record & mix sound",
    section: "Audio Studio",
    href: "/audio",
    summary: "Record uncompressed 24-bit WAV takes, monitor with logarithmic spectrum and correlation meters, and mix with EQ and dynamics.",
    tips: [
      "Creator and above also unlock Behringer X AIR / Midas M AIR network mixer control over LAN.",
      "Input monitoring defaults OFF so microphones never feed back unexpectedly.",
    ],
  },
  {
    num: "05",
    title: "Produce live broadcasts & podcasts",
    section: "Live & Podcast Studios",
    href: "/live",
    summary: "Switch cameras, lower thirds and audio routing in Live Studio, or record and edit multi-camera podcasts from transcripts.",
    tips: [
      "Live camera limits scale with your plan: 2 (Free), 4 (Creator), 6 (Pro), 12 (Studio).",
      "Use /live/remote to control scene switches from a phone on the same network.",
    ],
  },
  {
    num: "06",
    title: "Brand identity, delivery & plans",
    section: "Billing & Brand",
    href: "/billing",
    summary: "Review what is included in Starter, Creator, Professional and Studio — or activate any active free trial.",
    tips: [
      "Active trials automatically display on Billing with their exact expiration date.",
      "You can reopen this walkthrough anytime using the Guide button in the top bar.",
    ],
  },
] as const;

export function StudioOnboardingGuide({
  userEmail,
  openOverride,
  onCloseOverride,
}: {
  userEmail: string;
  openOverride?: boolean;
  onCloseOverride?: () => void;
}) {
  const storageKey = `${STORAGE_KEY_PREFIX}${userEmail || "anon"}`;
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (openOverride) {
      setIdx(0);
      setOpen(true);
      return;
    }
    try {
      if (!localStorage.getItem(storageKey)) {
        setOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey, openOverride]);

  function finish() {
    try {
      localStorage.setItem(storageKey, new Date().toISOString());
    } catch {
      // ignore
    }
    setOpen(false);
    onCloseOverride?.();
  }

  if (!open) return null;
  const step = STEPS[idx];
  const isLast = idx === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="DRIX STUDIO Quick Walkthrough">
      <div className="w-full max-w-xl rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-6 text-[#f5f5f7]">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#ff453a]">
              Welcome · Step {idx + 1} of {STEPS.length}
            </span>
            <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-white">
              {step.num} · {step.title}
            </h2>
          </div>
          <button type="button" onClick={finish} aria-label="Skip guide" className="text-[#71717a] hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <p className="text-[13px] leading-6 text-[#f5f5f7]">{step.summary}</p>
          <ul className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3.5 text-[12px] text-[#a1a1aa]">
            {step.tips.map(t => (
              <li key={t} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d11a2a]" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <Link
            href={step.href}
            onClick={finish}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] font-medium text-white hover:border-[#ff3746]/45"
          >
            Open {step.section} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Step progress bar */}
        <div className="mt-5 flex gap-1">
          {STEPS.map((s, i) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Go to step ${i + 1}`}
              className={`h-1 flex-1 rounded-full cursor-pointer ${i <= idx ? "bg-[#d11a2a]" : "bg-[rgba(18,18,24,0.58)]"}`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={finish} className="text-[12px] text-[#71717a] hover:text-white cursor-pointer">
            Skip walkthrough
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx(i => Math.max(0, i - 1))}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-white/[0.08] px-3 text-[12px] text-[#f5f5f7] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => (isLast ? finish() : setIdx(i => i + 1))}
              className="inline-flex h-9 items-center gap-1 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
            >
              {isLast ? "Start Working" : "Next"} {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
