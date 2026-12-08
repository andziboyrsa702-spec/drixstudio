import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Film, Layers, ShieldCheck, Sliders } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DrixWordmark } from "@/components/studio-shell";
import AuthForm from "./auth-form";

type Props = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (user) redirect("/");
  const params = await searchParams;

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-[#eceef2] grid lg:grid-cols-[1.1fr_0.9fr]">
      {/* Left: Studio Architectural Specification Panel */}
      <div className="hidden lg:flex flex-col justify-between border-r border-[#222730] bg-[#0e1014] p-10 xl:p-14">
        <div className="flex items-center justify-between">
          <Link href="/">
            <DrixWordmark />
          </Link>
          <span className="rounded-[2px] border border-[#2a303c] bg-[#14171c] px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] text-[#8d96a5]">
            BUILD v2.0 · PRODUCTION SUITE
          </span>
        </div>

        <div className="max-w-lg space-y-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#e0a130]">
              DRIX STUDIO WORKSTATION
            </p>
            <h1 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#f2f4f8]">
              Built for editors, sound engineers and broadcast teams.
            </h1>
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#8d96a5]">
              One dark, distraction-free environment for multi-track video editing, multi-cam
              podcast switching, live Web Audio mastering, short-form reframing and FFmpeg
              delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[#222730] pt-6">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[#2a303c] bg-[#16191f] text-[#e0a130]">
                <Film className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#eceef2]">
                  Non-Destructive NLE & Dedicated Render Worker
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#7c8494]">
                  Multi-track timeline, color grading, logo overlays and cloud H.264/AAC MP4
                  rendering without touching original source footage.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[#2a303c] bg-[#16191f] text-[#2d9b78]">
                <Sliders className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#eceef2]">
                  Real-Time Audio Engineering & Podcast Multi-Cam
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#7c8494]">
                  Parametric EQ, dynamics compression, live LUFS/VU metering and offline 48 kHz WAV
                  bouncing directly in the studio.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[#2a303c] bg-[#16191f] text-[#5e96cc]">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#eceef2]">
                  Private Storage & Row-Level Project Isolation
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#7c8494]">
                  Authenticated Supabase storage buckets with short-lived signed URLs and strict
                  project-role access control.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#222730] pt-5 font-mono text-[10.5px] text-[#687080]">
          <span>DRIX STUDIO MEDIA SYSTEMS</span>
          <span className="flex items-center gap-1.5">
            <Layers className="h-3 w-3 text-[#e0a130]" />
            48 kHz · Rec.709 · H.264/AAC
          </span>
        </div>
      </div>

      {/* Right: Clean Authentication Console */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] text-[#8d96a5] hover:text-[#eceef2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
          <div className="lg:hidden">
            <DrixWordmark compact />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-[390px] py-10">
          <div className="rounded-[4px] border border-[#252a33] bg-[#111317] p-7">
            <div className="mb-6 border-b border-[#222730] pb-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#e0a130]">
                OPERATOR ACCESS
              </p>
              <h2 className="mt-1.5 text-[22px] font-semibold tracking-tight text-[#eceef2]">
                Open your studio
              </h2>
              <p className="mt-1 text-[12px] text-[#8d96a5]">
                Sign in with your Supabase credentials or register a new production account.
              </p>
            </div>

            <AuthForm error={params.error} message={params.message} />
          </div>

          <p className="mt-5 text-center font-mono text-[10.5px] text-[#687080]">
            Protected by Supabase Auth & Row-Level Security
          </p>
        </div>

        <div className="text-center font-mono text-[10px] text-[#565d6b] lg:text-right">
          DRIX STUDIO · ALL RIGHTS RESERVED
        </div>
      </div>
    </div>
  );
}
