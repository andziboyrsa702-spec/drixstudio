import Link from "next/link";
import { headers } from "next/headers";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Clock,
  Download,
  Film,
  Mic2,
  Plus,
  Radio,
  Scissors,
  Upload,
  XCircle
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DrixWordmark, StudioShell } from "@/components/studio-shell";
import { getEntitlements } from "@/lib/entitlements";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";
import { parseProjectDescription, PROJECT_TYPE_LABELS } from "@/lib/types";

type RenderJobRow = {
  id: string;
  project_id: string;
  status: string;
  progress: number;
  output_bucket: string;
  output_path: string | null;
  output_size_bytes: number | null;
  error_message: string | null;
  created_at: string;
};

function ProductWindow({ mode }: { mode: "video" | "audio" | "podcast" }) {
  const isVideo = mode === "video";
  const isAudio = mode === "audio";
  const title = isVideo ? "VIDEO EDITOR" : isAudio ? "AUDIO ENGINEERING" : "PODCAST STUDIO";
  return (
    <div className="overflow-hidden rounded-xl border border-[#3a404b] bg-[#101216] shadow-[0_30px_100px_rgba(0,0,0,0.65)]">
      <div className="flex h-10 items-center justify-between border-b border-[#2b303a] bg-[#171a20] px-4">
        <div className="flex items-center gap-2">
          <img src="/brand/drix-studio-icon.png" alt="" width={18} height={18} />
          <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-[#e7e9ed]">DRIX STUDIO</span>
          <span className="hidden text-[9px] text-[#687180] sm:inline">/ {title}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ed1c2b]" />
          <span className="h-2 w-2 rounded-full bg-[#525966]" />
          <span className="h-2 w-2 rounded-full bg-[#525966]" />
        </div>
      </div>
      {isVideo ? (
        <div className="grid min-h-[310px] grid-cols-[minmax(0,1fr)_145px] sm:grid-cols-[minmax(0,1fr)_190px]">
          <div className="flex min-w-0 flex-col border-r border-[#2b303a]">
            <div className="flex h-8 items-center justify-between border-b border-[#272d37] px-3 font-mono text-[8px] text-[#778191]">
              <span>PROGRAM MONITOR</span><span>3840 × 2160 · 25 FPS</span>
            </div>
            <div className="relative flex min-h-[190px] flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_55%_38%,#55545a_0%,#282b31_38%,#0b0d11_78%)] p-5">
              <div className="absolute inset-x-[16%] bottom-0 h-[65%] rounded-t-[48%] bg-gradient-to-b from-[#62646a] to-[#202329] opacity-70 blur-[1px]" />
              <div className="absolute bottom-[12%] left-[22%] h-[52%] w-[22%] rounded-t-[45%] bg-gradient-to-b from-[#85858a] to-[#292c32]" />
              <div className="absolute bottom-[12%] right-[20%] h-[58%] w-[24%] rounded-t-[48%] bg-gradient-to-b from-[#777980] to-[#252830]" />
              <div className="absolute inset-4 border border-white/15" />
              <div className="absolute bottom-7 left-7 border-l-2 border-[#ed1c2b] bg-black/60 px-3 py-2">
                <div className="text-[8px] font-semibold tracking-[0.18em] text-white">INTERVIEW SEQUENCE</div>
                <div className="mt-1 text-[7px] text-white/60">CAM 01 · PRIMARY ANGLE</div>
              </div>
              <span className="absolute right-5 top-5 rounded-sm border border-white/20 bg-black/40 px-2 py-1 font-mono text-[8px] text-white/70">SAFE TITLE</span>
            </div>
            <div className="flex h-8 items-center justify-between border-y border-[#2b303a] bg-[#171a20] px-3 font-mono text-[8px] text-[#8992a0]">
              <span>00:01:24:12</span><span className="text-[#ed1c2b]">● PLAYBACK</span><span>FIT 100%</span>
            </div>
            <div className="space-y-2 bg-[#0d0f13] p-3">
              <div className="flex items-center justify-between font-mono text-[8px] text-[#7e8795]"><span>SEQUENCE TIMELINE</span><span>V2 · V1 · A1 · A2 · CC</span></div>
              {[
                { label: "V2", width: "62%", color: "from-[#87424a] to-[#49252c]" },
                { label: "V1", width: "88%", color: "from-[#536b85] to-[#293a4e]" },
                { label: "A1", width: "76%", color: "from-[#3f7a69] to-[#234b41]" },
                { label: "A2", width: "45%", color: "from-[#7b6b45] to-[#4a3c27]" }
              ].map(track => (
                <div key={track.label} className="flex h-5 items-center gap-2">
                  <span className="w-4 font-mono text-[8px] text-[#737d8b]">{track.label}</span>
                  <div className="relative h-full flex-1 rounded-sm bg-[#171b22]">
                    <div style={{ width: track.width }} className={`h-full rounded-sm border border-white/10 bg-gradient-to-r ${track.color}`} />
                    <div className="absolute left-[38%] top-0 h-full w-px bg-[#ed1c2b] shadow-[0_0_8px_#ed1c2b]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <aside className="space-y-3 bg-[#171a20] p-3">
            <div className="font-mono text-[8px] tracking-wider text-[#8b95a4]">MEDIA POOL</div>
            {["CAM_A001.MP4", "BROLL_04.MOV", "VOICE_TAKE.wav", "LOGO_ALPHA.png"].map((name, i) => (
              <div key={name} className="flex items-center gap-2 rounded border border-[#2a303a] bg-[#20242c] p-2">
                <span className={`h-7 w-8 rounded-sm ${i === 3 ? "bg-[#321b20]" : "bg-gradient-to-br from-[#59616c] to-[#252b34]"}`} />
                <span className="truncate font-mono text-[7px] text-[#aab1bc]">{name}</span>
              </div>
            ))}
            <div className="mt-4 border-t border-[#303641] pt-3">
              <div className="font-mono text-[8px] text-[#8992a0]">TRANSFORM</div>
              {["Scale", "Position X", "Position Y"].map((name, i) => (
                <div key={name} className="mt-3">
                  <div className="mb-1 flex justify-between text-[7px] text-[#87909d]"><span>{name}</span><span>{i === 0 ? "100%" : "0.0"}</span></div>
                  <div className="h-1 rounded bg-[#090a0d]"><div className="h-full rounded bg-[#c91522]" style={{ width: i === 0 ? "58%" : "50%" }} /></div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      ) : isAudio ? (
        <div className="grid min-h-[310px] grid-cols-1 gap-0 md:grid-cols-[1fr_190px]">
          <div className="border-b border-[#2b303a] p-3 md:border-b-0 md:border-r">
            <div className="mb-2 flex items-center justify-between font-mono text-[8px] text-[#8992a0]"><span>PARAMETRIC EQ · REAL-TIME ANALYSER</span><span>48 kHz</span></div>
            <div className="relative h-[190px] overflow-hidden rounded border border-[#303744] bg-[#080a0d]">
              <svg viewBox="0 0 600 190" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {Array.from({ length: 11 }).map((_, i) => <line key={`v${i}`} x1={i * 60} y1="0" x2={i * 60} y2="190" stroke="#303744" strokeWidth="1" />)}
                {Array.from({ length: 7 }).map((_, i) => <line key={`h${i}`} x1="0" y1={i * 31} x2="600" y2={i * 31} stroke="#303744" strokeWidth="1" />)}
                <path d="M0 148 C35 148 42 142 68 138 S105 120 132 132 S170 118 195 112 S232 84 258 105 S298 126 325 90 S360 55 388 82 S420 118 450 88 S492 70 520 82 S560 112 600 93" fill="none" stroke="#ed1c2b" strokeWidth="3" />
                <path d="M0 160 C45 152 50 146 90 148 S150 138 180 144 S235 122 270 134 S325 115 355 126 S420 108 455 125 S520 112 600 119 L600 190 L0 190Z" fill="url(#spectrumFill)" opacity=".45" />
                <defs><linearGradient id="spectrumFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ed1c2b" stopOpacity=".5"/><stop offset="1" stopColor="#ed1c2b" stopOpacity="0"/></linearGradient></defs>
                {[80, 185, 280, 375, 470].map((x, i) => <circle key={x} cx={x} cy={[132, 111, 103, 76, 88][i]} r="5" fill="#f5f6f8" stroke="#ed1c2b" strokeWidth="2" />)}
              </svg>
              <div className="absolute bottom-2 left-3 right-3 flex justify-between font-mono text-[7px] text-[#737d8b]"><span>20 Hz</span><span>100 Hz</span><span>1 kHz</span><span>10 kHz</span><span>20 kHz</span></div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {["LOW","LOW MID","HIGH MID","HIGH"].map((band,i) => <div key={band} className="rounded border border-[#303744] bg-[#171a20] p-2"><div className="font-mono text-[7px] text-[#7d8796]">{band}</div><div className="mt-2 h-12 rounded-sm bg-[#0b0d11] p-1"><div className="mx-auto h-full w-3 rounded-sm border border-[#626b79] bg-gradient-to-b from-[#69717e] to-[#292e36]" /></div><div className="mt-1 text-center font-mono text-[8px] text-[#e1e4e9]">{["+1.2","-0.8","+2.1","-0.3"][i]} dB</div></div>)}
            </div>
          </div>
          <aside className="grid grid-cols-2 gap-2 p-3 md:grid-cols-1">
            {["INPUT","COMPRESSOR","STEREO","OUTPUT"].map((label,i) => <div key={label} className="rounded border border-[#303744] bg-gradient-to-b from-[#252a33] to-[#14171c] p-3 shadow-inner"><div className="font-mono text-[8px] tracking-widest text-[#9ca5b2]">{label}</div><div className="mt-2 flex items-center gap-2"><div className="h-7 w-7 rounded-full border-[3px] border-[#656d79] bg-[radial-gradient(circle_at_35%_30%,#858d98,#20242b_65%)] shadow-[0_3px_5px_#050607]" /><div className="min-w-0"><div className="font-mono text-[9px] text-white">{["-12.4 dB","3.0:1","120%","-0.2 dB"][i]}</div><div className="mt-1 h-1 w-16 rounded bg-[#090a0d]"><div className="h-full rounded bg-[#ed1c2b]" style={{width:[ "56%","68%","73%","48%"][i]}} /></div></div></div></div>)}
          </aside>
        </div>
      ) : (
        <div className="grid min-h-[310px] grid-cols-1 gap-3 p-4 md:grid-cols-[1.2fr_.8fr]">
          <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-lg border border-[#333b47] bg-[radial-gradient(ellipse_at_50%_35%,#62636a_0%,#242830_42%,#0c0e12_80%)]">
            <div className="absolute bottom-0 left-[12%] h-[58%] w-[23%] rounded-t-[48%] bg-gradient-to-b from-[#a1a1a4] to-[#282b31]" />
            <div className="absolute bottom-0 left-[40%] h-[70%] w-[24%] rounded-t-[48%] bg-gradient-to-b from-[#777b83] to-[#242830]" />
            <div className="absolute bottom-0 right-[10%] h-[52%] w-[20%] rounded-t-[48%] bg-gradient-to-b from-[#999ba0] to-[#242830]" />
            <div className="absolute left-3 top-3 rounded bg-black/50 px-2 py-1 font-mono text-[8px] text-white">CAM 01 · ACTIVE</div>
            <div className="absolute bottom-3 left-3 border-l-2 border-[#ed1c2b] bg-black/60 px-3 py-2"><div className="text-[8px] font-semibold text-white">THE CONVERSATION</div><div className="text-[7px] text-white/60">HOST · GUEST · WIDE</div></div>
          </div>
          <div className="space-y-3">
            <div className="font-mono text-[8px] tracking-wider text-[#87909d]">CAMERA SWITCHER</div>
            {["CAM 01 · HOST","CAM 02 · GUEST","CAM 03 · WIDE"].map((cam,i)=><div key={cam} className={`flex items-center justify-between rounded border p-3 ${i===0?"border-[#a43a44] bg-[#321b20]":"border-[#303744] bg-[#20242c]"}`}><span className="font-mono text-[8px] text-[#d8dce2]">{cam}</span><span className={`h-2 w-2 rounded-full ${i===0?"bg-[#ed1c2b]":"bg-[#5c6674]"}`} /></div>)}
            <div className="rounded border border-[#303744] bg-[#171a20] p-3"><div className="font-mono text-[8px] text-[#87909d]">LAYOUT</div><div className="mt-2 grid grid-cols-3 gap-2">{["CUT","2-UP","PIP"].map((x,i)=><div key={x} className={`rounded border py-2 text-center font-mono text-[8px] ${i===0?"border-[#a43a44] text-white":"border-[#303744] text-[#7d8796]"}`}>{x}</div>)}</div></div>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between border-t border-[#2b303a] bg-[#171a20] px-4 py-2.5">
        <span className="font-mono text-[8px] tracking-[0.16em] text-[#7d8796]">INTERFACE PREVIEW · DRIX STUDIO</span>
        <span className="font-mono text-[8px] text-[#ed1c2b]">● SESSION READY</span>
      </div>
    </div>
  );
}

function PublicStudioLanding() {
  const windowsDownload = "https://github.com/andziboyrsa702-spec/drixstudio/releases/download/v1.3.1069/DRIX-STUDIO-Setup-1.3.1069-win-x64.exe";
  const releasesUrl = "https://github.com/andziboyrsa702-spec/drixstudio/releases";
  const modules = [
    { title: "Video editing", desc: "Build sequences with a multi-track timeline, program monitor, transform controls, color adjustments, captions and export queue.", icon: Film, detail: "MULTI-TRACK · COLOR · CAPTIONS" },
    { title: "Audio engineering", desc: "Edit and process sound with waveform views, parametric EQ, dynamics, metering and WAV mastering export.", icon: AudioLines, detail: "EQ · DYNAMICS · WAV MASTER" },
    { title: "Podcast production", desc: "Organise a three-camera conversation, switch angles, use split and picture-in-picture layouts, then hand off the cut to the editor.", icon: Mic2, detail: "3-CAMERA · LOWER THIRDS" },
    { title: "Short-form studio", desc: "Review transcript-based highlight candidates, adjust portrait framing, captions and branding, then queue approved clips for rendering.", icon: Scissors, detail: "9:16 · 4:5 · 1:1 · 16:9" },
    { title: "Live production", desc: "Bring live production controls, stream destinations and recording workflows into the same creative workspace.", icon: Radio, detail: "LIVE · RECORD · BROADCAST" },
    { title: "Brand & media library", desc: "Keep transparent logos, colour palettes, footage, audio and project assets organised in one place.", icon: CheckCircle2, detail: "ASSETS · BRAND · PROJECTS" }
  ];
  return (
    <main className="min-h-screen overflow-hidden bg-[#090a0d] text-[#f5f6f8]">
      <div className="pointer-events-none fixed inset-0 -z-0 opacity-30" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px)",backgroundSize:"56px 56px"}} />
      <header className="sticky top-0 z-40 border-b border-[#282d36] bg-[#090a0d]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link href="/" className="flex items-center gap-3">
            <img src="/brand/drix-studio-icon.png" alt="DRIX STUDIO" width={44} height={44} className="h-10 w-10 object-contain" />
            <span className="leading-tight"><span className="block text-[15px] font-bold tracking-[.18em] text-white">DRIX STUDIO</span><span className="mt-1 block text-[9px] tracking-[.25em] text-[#858d99]">CREATIVE PRODUCTION SUITE</span></span>
          </Link>
          <nav className="hidden items-center gap-8 text-[12px] font-medium text-[#a2a9b4] lg:flex">
            <a href="#suite" className="transition hover:text-white">The suite</a>
            <a href="#workflow" className="transition hover:text-white">Workflow</a>
            <a href="#downloads" className="transition hover:text-white">Downloads</a>
            <Link href="/help" className="transition hover:text-white">Help centre</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="hidden px-3 py-2 text-[12px] text-[#b7bdc7] transition hover:text-white sm:inline-flex">Sign in</Link>
            <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-md border border-[#ed1c2b] bg-[#c91522] px-4 text-[12px] font-semibold text-white shadow-[0_5px_24px_rgba(201,21,34,.2)] transition hover:bg-[#ed1c2b]">Open studio <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[.88fr_1.12fr] lg:px-12 lg:pb-28">
        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#343b46] bg-[#171a20] px-3 py-1.5 font-mono text-[9px] tracking-[.18em] text-[#aab2bf]"><span className="h-1.5 w-1.5 rounded-full bg-[#ed1c2b]" /> ONE WORKSPACE · EVERY STAGE OF PRODUCTION</div>
          <h1 className="max-w-[690px] text-[46px] font-semibold leading-[.99] tracking-[-.055em] text-white sm:text-[64px] xl:text-[76px]">Make the whole production <span className="text-[#ed1c2b]">flow.</span></h1>
          <p className="mt-7 max-w-[590px] text-[15px] leading-7 text-[#a2a9b4] sm:text-[17px]">Video editing, audio engineering, podcast production, live workflows and short-form delivery — brought together in one focused creative workspace.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#downloads" className="inline-flex h-12 items-center gap-2 rounded-md bg-[#c91522] px-6 text-[13px] font-semibold text-white shadow-[0_10px_30px_rgba(201,21,34,.22)] transition hover:-translate-y-0.5 hover:bg-[#ed1c2b]"><Download className="h-4 w-4" /> Download DRIX STUDIO</a>
            <a href="#suite" className="inline-flex h-12 items-center gap-2 rounded-md border border-[#3a414d] bg-[#171a20] px-6 text-[13px] font-semibold text-[#e3e6eb] transition hover:border-[#687282]">Explore the workspace <ArrowRight className="h-4 w-4" /></a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-[#77808e]"><span>Built for creators and production teams</span><span className="h-1 w-1 rounded-full bg-[#ed1c2b]" /><span>Desktop-first workflow</span><span className="h-1 w-1 rounded-full bg-[#ed1c2b]" /><span>Web workspace</span></div>
        </div>
        <div className="relative min-w-0">
          <div className="absolute -inset-8 rounded-full bg-[#c91522]/10 blur-[80px]" />
          <div className="relative rotate-[.35deg]"><ProductWindow mode="video" /></div>
          <div className="absolute -bottom-7 -left-4 hidden w-[47%] rounded-lg border border-[#3a404b] bg-[#171a20] p-3 shadow-2xl sm:block"><div className="mb-2 flex items-center justify-between"><span className="font-mono text-[8px] text-[#9ca5b2]">AUDIO MASTER BUS</span><span className="text-[8px] text-[#ed1c2b]">LIVE METER</span></div><div className="flex h-7 items-end gap-1">{Array.from({length:34}).map((_,i)=><span key={i} className="flex-1 rounded-t-[1px] bg-gradient-to-t from-[#8b1721] to-[#ed1c2b]" style={{height:`${18+((i*17)%75)}%`}} />)}</div></div>
          <div className="absolute -right-3 -top-7 hidden rounded-md border border-[#3a404b] bg-[#171a20] px-4 py-3 shadow-xl sm:block"><div className="font-mono text-[8px] text-[#7f8997]">PRODUCTION WORKSPACE</div><div className="mt-1 text-[11px] font-semibold text-white">One session. Multiple disciplines.</div></div>
        </div>
      </section>

      <section className="relative z-10 border-y border-[#292f39] bg-[#111419]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-y divide-[#292f39] px-5 sm:grid-cols-4 sm:divide-y-0 sm:px-8 lg:px-12">
          {[["4K","Project resolution options"],["60 FPS","Frame-rate options"],["48 kHz","WAV mastering output"],["3-CAMERA","Podcast switching"]].map(([value,label])=><div key={value} className="px-5 py-6 sm:px-7"><div className="font-mono text-[22px] font-semibold tracking-tight text-white sm:text-[26px]">{value}</div><div className="mt-1 text-[10px] text-[#8992a0] sm:text-[11px]">{label}</div></div>)}
        </div>
      </section>

      <section id="suite" className="relative z-10 mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
        <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl"><p className="font-mono text-[10px] tracking-[.22em] text-[#ed1c2b]">INSIDE THE WORKSPACE</p><h2 className="mt-4 text-[34px] font-semibold leading-tight tracking-[-.04em] text-white sm:text-[48px]">A production suite that works as one.</h2></div>
          <p className="max-w-md text-[13px] leading-6 text-[#939ba7]">Move between editing, sound, podcast sessions and delivery without losing the shape of your production.</p>
        </div>
        <div className="grid gap-12">
          <div className="grid items-center gap-8 lg:grid-cols-[.82fr_1.18fr]">
            <div className="order-2 lg:order-1"><ProductWindow mode="video" /></div>
            <div className="order-1 lg:order-2 lg:pl-12"><span className="font-mono text-[9px] tracking-[.2em] text-[#ed1c2b]">01 / EDIT</span><h3 className="mt-3 text-[28px] font-semibold tracking-[-.035em] text-white">Shape the story on a real timeline.</h3><p className="mt-4 text-[14px] leading-7 text-[#9ba3af]">Organise source media, build multi-track sequences, trim and split clips, adjust framing and colour, synchronise captions, and send finished renders to the export queue.</p><ul className="mt-5 grid gap-2 text-[12px] text-[#c4c9d1] sm:grid-cols-2">{["Media pool and preview monitor","Multi-track video and audio","Transform and colour controls","Caption and subtitle export"].map(x=><li key={x} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#ed1c2b]" />{x}</li>)}</ul><Link href="/editor" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-white transition hover:text-[#ed1c2b]">Explore video editing <ArrowRight className="h-3.5 w-3.5" /></Link></div>
          </div>
          <div className="grid items-center gap-8 lg:grid-cols-[1.18fr_.82fr]">
            <div className="lg:pr-12"><span className="font-mono text-[9px] tracking-[.2em] text-[#ed1c2b]">02 / SOUND</span><h3 className="mt-3 text-[28px] font-semibold tracking-[-.035em] text-white">Dial in every part of the mix.</h3><p className="mt-4 text-[14px] leading-7 text-[#9ba3af]">Work with waveform views, parametric equalisation, dynamics processing, level metering and an offline WAV master export path.</p><ul className="mt-5 grid gap-2 text-[12px] text-[#c4c9d1] sm:grid-cols-2">{["Parametric EQ and analyser","Compressor and gain controls","Live RMS and peak meters","48 kHz WAV master export"].map(x=><li key={x} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#ed1c2b]" />{x}</li>)}</ul><Link href="/audio" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-white transition hover:text-[#ed1c2b]">Explore audio engineering <ArrowRight className="h-3.5 w-3.5" /></Link></div>
            <div><ProductWindow mode="audio" /></div>
          </div>
          <div className="grid items-center gap-8 lg:grid-cols-[.82fr_1.18fr]">
            <div className="order-2 lg:order-1"><ProductWindow mode="podcast" /></div>
            <div className="order-1 lg:order-2 lg:pl-12"><span className="font-mono text-[9px] tracking-[.2em] text-[#ed1c2b]">03 / RECORD & SWITCH</span><h3 className="mt-3 text-[28px] font-semibold tracking-[-.035em] text-white">Keep every camera in the conversation.</h3><p className="mt-4 text-[14px] leading-7 text-[#9ba3af]">Assign host, guest and wide angles, cut between cameras, choose split-screen or picture-in-picture layouts and create lower thirds before sending the cut into the editor.</p><ul className="mt-5 grid gap-2 text-[12px] text-[#c4c9d1] sm:grid-cols-2">{["Three camera angle assignment","Keyboard camera switching","Split-screen and picture-in-picture","Lower thirds and editor handoff"].map(x=><li key={x} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#ed1c2b]" />{x}</li>)}</ul><Link href="/podcast" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-white transition hover:text-[#ed1c2b]">Explore podcast production <ArrowRight className="h-3.5 w-3.5" /></Link></div>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-y border-[#292f39] bg-[#111419]">
        <div className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12">
          <div className="max-w-2xl"><p className="font-mono text-[10px] tracking-[.22em] text-[#ed1c2b]">MORE THAN THE EDITOR</p><h2 className="mt-4 text-[34px] font-semibold tracking-[-.04em] text-white sm:text-[46px]">The rest of the production, covered.</h2><p className="mt-4 text-[14px] leading-7 text-[#969eaa]">Purpose-built spaces for the work that happens before and after the cut.</p></div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-[#303744] bg-[#303744] sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((item,i)=>{const Icon=item.icon;return <article key={item.title} className="group bg-[#171a20] p-7 transition-colors hover:bg-[#1d2129]"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#3b424e] bg-[#22262e] text-[#ed1c2b]"><Icon className="h-5 w-5" /></span><span className="font-mono text-[9px] text-[#687281]">0{i+1}</span></div><h3 className="mt-6 text-[17px] font-semibold text-white">{item.title}</h3><p className="mt-3 min-h-[78px] text-[12px] leading-6 text-[#969eaa]">{item.desc}</p><div className="mt-5 border-t border-[#303744] pt-4 font-mono text-[8px] tracking-[.12em] text-[#8b94a2]">{item.detail}</div></article>})}
          </div>
        </div>
      </section>

      <section id="workflow" className="relative z-10 mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-[.75fr_1.25fr]">
          <div><p className="font-mono text-[10px] tracking-[.22em] text-[#ed1c2b]">A CLEAR WORKFLOW</p><h2 className="mt-4 text-[34px] font-semibold tracking-[-.04em] text-white sm:text-[44px]">From first file to final delivery.</h2><p className="mt-5 text-[13px] leading-7 text-[#969eaa]">Keep the production organised from the first import through review, finishing and delivery.</p><Link href="/help/complete-guide" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-white hover:text-[#ed1c2b]">Read the complete guide <ArrowUpRight className="h-4 w-4" /></Link></div>
          <div className="divide-y divide-[#303744] border-y border-[#303744]">
            {[["01","Create a project","Choose a production type, frame size, resolution and frame rate."],["02","Bring in your media","Import footage, audio, graphics and transparent brand assets."],["03","Edit and finish","Build the sequence, refine the sound, prepare captions and review."],["04","Render and deliver","Queue your export, track progress and retrieve the finished master."]].map(([n,title,desc])=><div key={n} className="grid gap-2 py-6 sm:grid-cols-[56px_1fr] sm:gap-5"><span className="font-mono text-[12px] text-[#ed1c2b]">{n}</span><div><h3 className="text-[15px] font-semibold text-white">{title}</h3><p className="mt-2 text-[12px] leading-6 text-[#969eaa]">{desc}</p></div></div>)}
          </div>
        </div>
      </section>

      <section id="downloads" className="relative z-10 border-y border-[#303744] bg-[#111419]">
        <div className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end"><div className="max-w-2xl"><p className="font-mono text-[10px] tracking-[.22em] text-[#ed1c2b]">GET DRIX STUDIO</p><h2 className="mt-4 text-[36px] font-semibold tracking-[-.045em] text-white sm:text-[48px]">Choose your platform.</h2><p className="mt-4 text-[13px] leading-7 text-[#969eaa]">Download the desktop application or open the studio in your browser. Platform availability is shown honestly below.</p></div><a href="https://github.com/andziboyrsa702-spec/drixstudio/releases" target="_blank" rel="noreferrer" className="text-[11px] text-[#aab2bf] underline decoration-[#555e6b] underline-offset-4 hover:text-white">All release notes and downloads</a></div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <article className="flex flex-col rounded-xl border border-[#ed1c2b]/60 bg-[#1b171a] p-6 shadow-[0_12px_50px_rgba(201,21,34,.08)]"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#754047] bg-[#321b20] text-white"><Download className="h-5 w-5" /></span><span className="rounded-full border border-[#427c59] bg-[#183323] px-2.5 py-1 font-mono text-[8px] text-[#8cdaa7]">AVAILABLE</span></div><h3 className="mt-6 text-[18px] font-semibold text-white">Windows</h3><p className="mt-2 text-[12px] leading-6 text-[#a5abb6]">Windows x64 installer. Published release: v1.3.1069.</p><a href={windowsDownload} className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#c91522] px-4 text-[12px] font-semibold text-white transition hover:bg-[#ed1c2b]">Download for Windows <Download className="h-3.5 w-3.5" /></a><span className="mt-3 font-mono text-[8px] text-[#737d8b]">.EXE · X64</span></article>
            <article className="flex flex-col rounded-xl border border-[#343b46] bg-[#171a20] p-6"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#3b424e] bg-[#22262e] text-white"><span className="text-[20px]">⌘</span></span><span className="rounded-full border border-[#525966] bg-[#22262e] px-2.5 py-1 font-mono text-[8px] text-[#b6bec9]">NOT PUBLISHED</span></div><h3 className="mt-6 text-[18px] font-semibold text-white">macOS</h3><p className="mt-2 text-[12px] leading-6 text-[#a5abb6]">macOS packages are not available in the public releases yet.</p><a href={releasesUrl} target="_blank" rel="noreferrer" className="mt-auto inline-flex h-11 items-center justify-center rounded-md border border-[#454d5a] px-4 text-[12px] font-semibold text-white transition hover:border-[#737e8e]">Check release page <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></a></article>
            <article className="flex flex-col rounded-xl border border-[#343b46] bg-[#171a20] p-6"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#3b424e] bg-[#22262e] text-white"><span className="text-[20px]">⌁</span></span><span className="rounded-full border border-[#525966] bg-[#22262e] px-2.5 py-1 font-mono text-[8px] text-[#b6bec9]">NOT PUBLISHED</span></div><h3 className="mt-6 text-[18px] font-semibold text-white">Linux</h3><p className="mt-2 text-[12px] leading-6 text-[#a5abb6]">Linux packages are not available in the public releases yet.</p><a href={releasesUrl} target="_blank" rel="noreferrer" className="mt-auto inline-flex h-11 items-center justify-center rounded-md border border-[#454d5a] px-4 text-[12px] font-semibold text-white transition hover:border-[#737e8e]">Check release page <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></a></article>
          </div>
          <p className="mt-6 text-[10px] leading-5 text-[#747d8b]">The browser workspace is available from the <Link href="/login" className="text-[#c8ced7] underline underline-offset-4">sign-in page</Link>. Desktop package availability can vary by release.</p>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="font-mono text-[10px] tracking-[.22em] text-[#ed1c2b]">GOOD TO KNOW</p><h2 className="mt-4 text-[32px] font-semibold tracking-[-.04em] text-white">Before you get started.</h2></div>
          <div className="divide-y divide-[#303744] border-y border-[#303744]">
            {[["Is DRIX STUDIO a desktop app or a web app?","Both experiences are part of the same project. You can access the browser workspace and download the published Windows desktop installer."],["What kind of work can I do?","Video editing, audio engineering, podcast production, live production workflows, short-form reframing, media organisation and publishing preparation."],["Can I export finished videos?","The editor queues MP4 rendering through the FFmpeg worker. Export availability depends on your project setup and configured services."],["Are macOS and Linux installers available?","Not in the current public release. The download section links to the official release page so you can check when packages are published."],["Where can I learn the controls?","Visit the Help Centre and Complete Guide from the navigation or application footer."]].map(([q,a])=><details key={q} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-semibold text-[#e5e8ed] marker:hidden">{q}<span className="text-[#ed1c2b] transition group-open:rotate-45">+</span></summary><p className="mt-3 max-w-3xl text-[12px] leading-6 text-[#969eaa]">{a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="relative z-10 px-5 pb-24 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-7 rounded-xl border border-[#67313a] bg-[radial-gradient(ellipse_at_90%_0%,rgba(201,21,34,.2),transparent_55%),#171a20] p-8 sm:p-12 md:flex-row md:items-center"><div><p className="font-mono text-[9px] tracking-[.2em] text-[#ed1c2b]">YOUR NEXT PRODUCTION STARTS HERE</p><h2 className="mt-3 text-[30px] font-semibold tracking-[-.04em] text-white sm:text-[38px]">Bring the whole workflow together.</h2><p className="mt-3 text-[12px] text-[#a2a9b4]">Open your workspace and start with the work in front of you.</p></div><Link href="/login" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-[#c91522] px-6 text-[12px] font-semibold text-white transition hover:bg-[#ed1c2b]">Open DRIX STUDIO <ArrowUpRight className="h-4 w-4" /></Link></div>
      </section>

      <footer className="relative z-10 border-t border-[#292f39] bg-[#090a0d]">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center lg:px-12">
          <div className="flex items-center gap-3"><img src="/brand/drix-studio-icon.png" alt="" width={34} height={34} /><div><div className="text-[12px] font-bold tracking-[.18em] text-white">DRIX STUDIO</div><div className="mt-1 text-[9px] tracking-[.18em] text-[#77808e]">VIDEO · AUDIO · PRODUCTION</div></div></div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-[#929aa6]"><Link href="/help">Help Centre</Link><Link href="/help/complete-guide">Complete Guide</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link><a href="https://github.com/andziboyrsa702-spec/drixstudio" target="_blank" rel="noreferrer">GitHub</a><a href={releasesUrl} target="_blank" rel="noreferrer">Releases</a></nav>
          <span className="font-mono text-[9px] text-[#697381]">© {new Date().getFullYear()} DRIX STUDIO</span>
        </div>
      </footer>
    </main>
  );
}

export default async function HomePage() {
  const requestHeaders = await headers();
  if (requestHeaders.get("x-drix-site-mode") === "marketing") {
    return <PublicStudioLanding />;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return <PublicStudioLanding />;
  }

  const [
    { data: profile },
    { data: projects, error: projectsError },
    { data: assets },
    { data: renderJobs }
  ] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("projects")
      .select("id, name, description, status, updated_at, created_at")
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase.from("media_assets").select("id, project_id, media_type, size_bytes, created_at"),
    supabase
      .from("render_jobs")
      .select(
        "id, project_id, status, progress, output_bucket, output_path, output_size_bytes, error_message, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(8)
  ]);

  const displayName =
    profile?.display_name ||
    (typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : null) ||
    user.email?.split("@")[0] ||
    "Producer";

  const projectList = projects ?? [];
  const assetList = assets ?? [];
  const jobList = (renderJobs ?? []) as RenderJobRow[];

  const totalStorageBytes = assetList.reduce((acc, item) => acc + (item.size_bytes ?? 0), 0);
  const entitlements = getEntitlements("starter");
  const storagePercent = Math.min(
    100,
    Math.round((totalStorageBytes / entitlements.limits.storageBytes) * 100)
  );

  const activeProjects = projectList.filter(p => p.status === "active").length;
  const queuedOrRunningJobs = jobList.filter(j => ["queued", "running"].includes(j.status)).length;
  const completedJobs = jobList.filter(j => j.status === "succeeded");

  const projectMap = new Map(projectList.map(p => [p.id, p.name]));
  const assetCountByProject = new Map<string, number>();
  for (const a of assetList) {
    assetCountByProject.set(a.project_id, (assetCountByProject.get(a.project_id) ?? 0) + 1);
  }

  const exportDownloadMap = new Map<string, string>();
  await Promise.all(
    completedJobs.slice(0, 5).map(async job => {
      if (!job.output_path) return;
      const { data } = await supabase.storage
        .from(job.output_bucket)
        .createSignedUrl(job.output_path, 3600);
      if (data?.signedUrl) exportDownloadMap.set(job.id, data.signedUrl);
    })
  );

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Overview"
      actions={
        <>
          <Link
            href="/media"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#343d4f] bg-[#202530] px-3 text-[12.5px] font-medium text-[#d4d4d4] transition-colors hover:border-[#3d3d3d] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-[#8a8a8a]" />
            <span className="hidden sm:inline">Import</span>
          </Link>
          <Link
            href="/projects?new=1"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#b83b44] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#ca4a53] transition-colors "
          >
            <Plus className="h-3.5 w-3.5" />
            New project
          </Link>
        </>
      }
    >
      <div className="mx-auto max-w-[1380px] space-y-7">
        {/* Apple Pro-App Studio Hero Banner & Quick-Launch Suite */}
        <section className="studio-panel overflow-hidden rounded-md border border-[#2c3442] p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#282f3c] pb-5">
            <div>
              <p className="text-[12px] font-medium text-[#808080]">DRIX STUDIO Workspace</p>
              <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-white">
                Welcome back{displayName ? `, ${displayName}` : ""}
              </h1>
              <p className="mt-1 text-[13px] text-[#888888]">
                Jump straight into a studio module or resume one of your recent productions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/templates"
                className="studio-keycap inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-[12.5px] font-medium text-[#e0e0e0]"
              >
                Browse templates
              </Link>
              <Link
                href="/projects?new=1"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#b83b44] px-4 text-[12.5px] font-medium text-white hover:bg-[#ca4a53]"
              >
                <Plus className="h-3.5 w-3.5" /> New production
              </Link>
            </div>
          </div>

          {/* 5 Core Studio Modules Quick-Launch Dock */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { href: projectList[0] ? `/editor/${projectList[0].id}` : "/editor", title: "Video Editor", sub: "Timeline, Grade & Export", icon: Film },
              { href: "/audio", title: "Audio Studio", sub: "DAW, EQ, Auto-Tune & FX", icon: AudioLines },
              { href: "/live", title: "Live Broadcast", sub: "Multi-Cam, IP & Record", icon: Radio },
              { href: "/podcast", title: "Podcast Studio", sub: "Multi-Angle Switcher", icon: Mic2 },
              { href: "/shorts", title: "Shorts Factory", sub: "9:16 Reframe & Export", icon: Scissors }
            ].map(mod => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.title}
                  href={mod.href}
                  className="studio-card group flex flex-col justify-between rounded-md p-3.5 transition-colors hover:border-[#55505a]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#374053] bg-[#252b38] text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#666] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <div className="mt-3.5">
                    <div className="text-[13.5px] font-semibold text-white">{mod.title}</div>
                    <div className="mt-0.5 text-[11.5px] text-[#808080]">{mod.sub}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Quiet Horizontal Metrics Strip */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="studio-card rounded-md p-4">
            <div className="text-[12px] text-[#808080]">Projects</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold tracking-tight text-white">
                {projectList.length}
              </span>
              <span className="text-[12px] text-[#757575]">{activeProjects} active</span>
            </div>
          </div>

          <div className="studio-card rounded-md p-4">
            <div className="text-[12px] text-[#808080]">Media assets</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold tracking-tight text-white">
                {assetList.length}
              </span>
              <span className="text-[12px] text-[#757575]">private files</span>
            </div>
          </div>

          <div className="studio-card rounded-md p-4">
            <div className="text-[12px] text-[#808080]">Render queue</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold tracking-tight text-white">
                {queuedOrRunningJobs}
              </span>
              <span className="text-[12px] text-[#757575]">
                {completedJobs.length} exported
              </span>
            </div>
          </div>

          <div className="studio-card rounded-md p-4">
            <div className="flex items-center justify-between text-[12px] text-[#808080]">
              <span>Cloud storage</span>
              <span className="font-mono text-[11px] text-[#909090]">{storagePercent}%</span>
            </div>
            <div className="mt-1.5 text-[20px] font-semibold tracking-tight text-white">
              {formatBytes(totalStorageBytes)}
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#2c3444]">
              <div
                className="h-full rounded-full bg-[#e6e6e6]"
                style={{ width: `${Math.max(2, storagePercent)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Recent Productions — Resolve / Frame.io 16:9 Cinema Grid */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[14px] font-medium text-[#f2f2f2]">Recent projects</h2>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-[12.5px] text-[#8a8a8a] transition-colors hover:text-white"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {projectsError ? (
            <div className="rounded-md border border-[#4a2020] bg-[#1a1010] p-4 text-[13px] text-[#f0a5a5]">
              Could not load projects: {projectsError.message}
            </div>
          ) : projectList.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {projectList.slice(0, 8).map(project => {
                const { specs } = parseProjectDescription(project.description);
                const mediaCount = assetCountByProject.get(project.id) ?? 0;
                return (
                  <article
                    key={project.id}
                    className="group overflow-hidden rounded-md border border-[#2a313f] bg-[#1d222b] transition-colors hover:border-[#363636]"
                  >
                    <Link
                      href={`/editor/${project.id}`}
                      className="relative flex aspect-video items-center justify-center bg-[#13171e] border-b border-[#272e3b]"
                    >
                      {/* Subtle cinema frame crop corner ticks */}
                      <span className="absolute left-3 top-3 h-2.5 w-2.5 border-l border-t border-[#394356]" />
                      <span className="absolute right-3 top-3 h-2.5 w-2.5 border-r border-t border-[#394356]" />
                      <span className="absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#394356]" />
                      <span className="absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#394356]" />

                      <Film className="h-6 w-6 text-[#383838] transition-colors group-hover:text-[#9a9a9a]" />

                      <span className="absolute bottom-2.5 left-3 font-mono text-[10px] text-[#757575]">
                        {specs.aspectRatio}
                      </span>
                      <span className="absolute bottom-2.5 right-3 font-mono text-[10px] text-[#757575]">
                        {specs.resolution.toUpperCase()} · {specs.fps}p
                      </span>
                    </Link>

                    <div className="p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/editor/${project.id}`}
                          className="truncate text-[13.5px] font-medium text-[#f2f2f2] hover:text-white"
                        >
                          {project.name}
                        </Link>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11.5px] text-[#757575]">
                        <span>{PROJECT_TYPE_LABELS[specs.type]}</span>
                        <span>
                          {mediaCount} file{mediaCount === 1 ? "" : "s"} ·{" "}
                          {formatRelativeDate(project.updated_at)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 border-t border-[#1e1e1e] pt-2.5 text-[11.5px]">
                        <Link
                          href={`/editor/${project.id}`}
                          className="rounded-md bg-[#2c3444] px-2.5 py-1 font-medium text-[#f0f0f0] transition-colors hover:bg-[#2d2d2d]"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/audio?project=${project.id}`}
                          className="rounded-md px-2 py-1 text-[#8a8a8a] transition-colors hover:bg-[#2a3140] hover:text-white"
                        >
                          Audio
                        </Link>
                        <Link
                          href={`/podcast?project=${project.id}`}
                          className="rounded-md px-2 py-1 text-[#8a8a8a] transition-colors hover:bg-[#2a3140] hover:text-white"
                        >
                          Podcast
                        </Link>
                        <Link
                          href={`/shorts?project=${project.id}`}
                          className="rounded-md px-2 py-1 text-[#8a8a8a] transition-colors hover:bg-[#2a3140] hover:text-white"
                        >
                          Shorts
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#343d4f] bg-[#1b2028] px-6 py-14 text-center">
              <p className="text-[14px] font-medium text-white">No projects yet</p>
              <p className="mt-1 max-w-sm text-[13px] text-[#7a7a7a]">
                Create your first project to upload source media, cut timelines and render MP4
                exports.
              </p>
              <Link
                href="/projects?new=1"
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#b83b44] px-4 text-[12.5px] font-medium text-white hover:bg-[#ca4a53]"
              >
                <Plus className="h-3.5 w-3.5" />
                Create project
              </Link>
            </div>
          )}
        </section>

        {/* Render Queue & Recent Exports */}
        <section className="rounded-md border border-[#2a313f] bg-[#1b2028]">
          <div className="flex items-center justify-between border-b border-[#272e3b] px-5 py-3.5">
            <h2 className="text-[13.5px] font-medium text-[#f2f2f2]">Render queue & exports</h2>
            <Link
              href="/publishing"
              className="text-[12px] text-[#858585] transition-colors hover:text-white"
            >
              Publishing →
            </Link>
          </div>

          {jobList.length > 0 ? (
            <div className="divide-y divide-[#252b37]">
              {jobList.map(job => {
                const dl = exportDownloadMap.get(job.id);
                return (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[#efefef]">
                        {projectMap.get(job.project_id) ?? "Project Export"}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[#757575]">
                        {formatRelativeDate(job.created_at)}
                        {job.output_size_bytes ? ` · ${formatBytes(job.output_size_bytes)}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {job.status === "succeeded" ? (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#4ec98c]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </span>
                      ) : job.status === "failed" ? (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#e56b6f]">
                          <XCircle className="h-3.5 w-3.5" /> Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#cccccc]">
                          <Clock className="h-3.5 w-3.5" /> {job.status} {job.progress}%
                        </span>
                      )}

                      {dl && (
                        <a
                          href={dl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#374053] bg-[#252b38] px-2.5 text-[12px] font-medium text-[#ececec] hover:border-[#444444]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download MP4
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-[13px] text-[#757575]">
              No exports queued yet. Open any project in the Video Editor to render an MP4 master.
            </div>
          )}
        </section>

        {/* Quiet Platform Legal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#252b37] pt-4 text-[11.5px] text-[#6e6e6e]">
          <span>DRIX STUDIO · Professional Multimedia Production Platform</span>
          <div className="flex items-center gap-4">
            <Link href="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/legal/cookies" className="hover:text-white">Cookies</Link>
            <Link href="/settings" className="hover:text-white">Account Settings</Link>
          </div>
        </footer>
      </div>
    </StudioShell>
  );
}
