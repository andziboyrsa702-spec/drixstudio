import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Clock,
  Download,
  Film,
  FolderKanban,
  HardDrive,
  Layers,
  Mic2,
  Palette,
  Play,
  Plus,
  Scissors,
  Send,
  Shield,
  Sliders,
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

function PublicStudioLanding() {
  const modules = [
    {
      icon: Film,
      code: "01 / NLE",
      title: "Non-Linear Video Editor",
      body: "Multi-track V1/V2/A1/A2/CC timeline, precision frame stepping, color grading, logo compositing, SRT/VTT captions and cloud FFmpeg MP4 rendering."
    },
    {
      icon: AudioLines,
      code: "02 / DSP",
      title: "Audio Engineering Studio",
      body: "Real-time Web Audio parametric EQ, dynamics compression, high-pass hum filtering, live VU/LUFS loudness meters and offline 48 kHz WAV export."
    },
    {
      icon: Mic2,
      code: "03 / MULTICAM",
      title: "Podcast Production Studio",
      body: "Multi-camera angle switching, split-screen & speaker layouts, lower-third speaker titles, intro/outro sequencing and direct timeline handoff."
    },
    {
      icon: Scissors,
      code: "04 / VERTICAL",
      title: "Shorts Factory",
      body: "Audio-energy highlight detection, 9:16 / 4:5 / 1:1 focal reframing, opening hook overlays and candidate clip review before export."
    },
    {
      icon: Palette,
      code: "05 / IDENTITY",
      title: "Brand & Graphics Studio",
      body: "Alpha-preserved transparent PNG/SVG logos, broadcast lower thirds, reusable watermark presets and multi-brand configuration."
    },
    {
      icon: Send,
      code: "06 / DELIVER",
      title: "Render Queue & Publishing",
      body: "Dedicated containerized FFmpeg worker, signed private export storage, metadata packaging and structured social distribution workflows."
    }
  ];

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-[#eceef2]">
      {/* Broadcast Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#222730] bg-[#0a0b0d]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-5 sm:px-8">
          <Link href="/">
            <DrixWordmark />
          </Link>
          <nav className="hidden items-center gap-7 text-[12.5px] font-medium text-[#9aa2b1] md:flex">
            <a href="#workstation" className="hover:text-[#eceef2]">
              Workstation
            </a>
            <a href="#modules" className="hover:text-[#eceef2]">
              Production Modules
            </a>
            <a href="#architecture" className="hover:text-[#eceef2]">
              Pipeline
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-[3px] border border-[#2c323e] bg-[#14171c] px-3.5 py-1.5 text-[12px] font-medium text-[#d8dce4] hover:border-[#3e4656] hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3.5 py-1.5 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
            >
              Open Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="workstation" className="border-b border-[#222730]">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-[2px] border border-[#2a303c] bg-[#12151a] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#e0a130]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e0a130]" />
                PROFESSIONAL MULTIMEDIA PRODUCTION PLATFORM
              </div>
              <h1 className="mt-5 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#f4f6fa] sm:text-[48px]">
                Post-production engineered for serious studios.
              </h1>
              <p className="mt-5 max-w-[540px] text-[14.5px] leading-[1.65] text-[#9aa2b1]">
                Upload raw footage, cut multi-track sequences, switch multi-camera podcasts, master
                broadcast audio, reframe vertical shorts and deliver verified MP4 masters — all from
                one unified dark editing workstation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-[3px] bg-[#e0a130] px-5 text-[13px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
                >
                  Launch Production Workspace
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <a
                  href="#modules"
                  className="inline-flex h-10 items-center gap-2 rounded-[3px] border border-[#2f3542] bg-[#14171c] px-5 text-[13px] font-medium text-[#dce0e8] hover:border-[#434b5c]"
                >
                  Explore Studio Modules
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#222730] pt-6">
                <div>
                  <div className="font-mono text-[15px] font-semibold text-[#eceef2]">
                    Rec.709 / 4K
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#7c8494]">
                    Color & transform pipeline
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[15px] font-semibold text-[#eceef2]">
                    48 kHz DSP
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#7c8494]">
                    EQ, compression & LUFS
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[15px] font-semibold text-[#eceef2]">
                    FFmpeg Cloud
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#7c8494]">
                    Dedicated render worker
                  </div>
                </div>
              </div>
            </div>

            {/* Authentic Architectural NLE Preview Frame (Matte Graphite, Zero Neon) */}
            <div className="rounded-[4px] border border-[#2b313d] bg-[#111317] shadow-2xl">
              {/* Top Window Chrome */}
              <div className="flex items-center justify-between border-b border-[#222730] bg-[#16191e] px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2f3644]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2f3644]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2f3644]" />
                  <span className="ml-2 font-mono text-[10.5px] text-[#8e96a5]">
                    EP042_STUDIO_MASTER.drix
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px]">
                  <span className="text-[#9aa2b1]">1920×1080</span>
                  <span className="text-[#9aa2b1]">24.00 FPS</span>
                  <span className="rounded-[2px] bg-[#2a1718] px-1.5 py-0.5 text-[#ea6868]">
                    PGM
                  </span>
                </div>
              </div>

              {/* Monitor + Inspector Row */}
              <div className="grid grid-cols-[1.55fr_0.85fr] border-b border-[#222730]">
                {/* Program Monitor */}
                <div className="border-r border-[#222730] p-3">
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[2px] border border-[#262b34] bg-[#07080a]">
                    {/* Broadcast safe guides */}
                    <div className="safe-action-guide" />
                    <div className="safe-title-guide" />
                    {/* Studio Monitor Frame Content */}
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[3px] border border-[#343b49] bg-[#12151a] text-[#e0a130]">
                        <Play className="h-4 w-4 fill-current" />
                      </div>
                      <span className="font-mono text-[10px] tracking-[0.14em] text-[#8d96a5]">
                        PROGRAM MONITOR · CAM A
                      </span>
                    </div>
                    <div className="absolute left-2.5 top-2 rounded-[2px] bg-[#0e1014]/90 px-1.5 py-0.5 font-mono text-[9.5px] text-[#c5cbd6]">
                      TC 00:14:22:08
                    </div>
                    <div className="absolute bottom-2 right-2.5 rounded-[2px] border border-[#2e3440] bg-[#0e1014]/90 px-2 py-0.5 font-mono text-[9px] text-[#e0a130]">
                      DRIX BROADCAST
                    </div>
                  </div>
                  {/* Transport Strip */}
                  <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-[#9aa2b1]">
                    <span>00:14:22:08</span>
                    <div className="flex items-center gap-2">
                      <span className="rounded-[2px] border border-[#2c323e] bg-[#181b21] px-1.5 py-0.5 text-[#eceef2]">
                        1.0×
                      </span>
                      <span className="text-[#3fc194]">-14.2 LUFS</span>
                    </div>
                    <span>00:48:10:00</span>
                  </div>
                </div>

                {/* Color & Audio Inspector */}
                <div className="bg-[#0f1115] p-3 text-[10.5px]">
                  <div className="mb-2.5 flex items-center justify-between border-b border-[#222730] pb-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#9aa2b1]">
                    <span>Inspector</span>
                    <span className="text-[#e0a130]">Color</span>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { label: "Exposure", val: "+0.15", pct: "58%" },
                      { label: "Contrast", val: "+12", pct: "64%" },
                      { label: "Saturation", val: "+6", pct: "54%" },
                      { label: "Temp", val: "5400K", pct: "61%" }
                    ].map(row => (
                      <div key={row.label}>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-[#8e96a5]">{row.label}</span>
                          <span className="font-mono text-[#d4d8e0]">{row.val}</span>
                        </div>
                        <div className="mt-1 h-1 w-full rounded-full bg-[#20242c]">
                          <div className="h-1 rounded-full bg-[#e0a130]" style={{ width: row.pct }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3.5 border-t border-[#222730] pt-2.5">
                    <div className="mb-1.5 flex justify-between font-mono text-[9.5px] text-[#8e96a5]">
                      <span>MASTER L/R</span>
                      <span className="text-[#3fc194]">-3.2 dB</span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[#1b1f26]">
                        <div className="h-full w-[76%] bg-[#2d9b78]" />
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[#1b1f26]">
                        <div className="h-full w-[72%] bg-[#2d9b78]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Multi-Track Timeline Strip */}
              <div className="relative bg-[#0d0f13] p-3">
                {/* Playhead line */}
                <div className="pointer-events-none absolute bottom-3 left-[44%] top-3 z-10 w-[1.5px] bg-[#d64545]">
                  <div className="-ml-[4px] h-2 w-2.5 bg-[#d64545]" />
                </div>

                <div className="mb-2 flex justify-between border-b border-[#1e232c] pb-1 font-mono text-[9px] text-[#687080]">
                  <span>00:00</span>
                  <span>00:10</span>
                  <span>00:20</span>
                  <span>00:30</span>
                  <span>00:40</span>
                </div>

                <div className="space-y-1.5">
                  <div className="grid grid-cols-[34px_1fr] items-center gap-2">
                    <span className="font-mono text-[9.5px] font-semibold text-[#b8894c]">V2</span>
                    <div className="flex h-5 items-center gap-1 rounded-[2px] bg-[#13161b] px-1">
                      <div className="ml-[8%] h-3.5 w-[22%] rounded-[2px] border border-[#9a6b3e] bg-[#4c341f] px-1.5 font-mono text-[8.5px] leading-3.5 text-[#ebd2b4] truncate">
                        LOGO_BUG.png
                      </div>
                      <div className="ml-[18%] h-3.5 w-[28%] rounded-[2px] border border-[#9a6b3e] bg-[#4c341f] px-1.5 font-mono text-[8.5px] leading-3.5 text-[#ebd2b4] truncate">
                        LOWER_THIRD
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[34px_1fr] items-center gap-2">
                    <span className="font-mono text-[9.5px] font-semibold text-[#5e96cc]">V1</span>
                    <div className="flex h-7 items-center gap-1 rounded-[2px] bg-[#13161b] px-1">
                      <div className="h-5 w-[34%] rounded-[2px] border border-[#4a7eb1] bg-[#243f5c] px-2 font-mono text-[9px] leading-5 text-[#dce9f7] truncate">
                        A001_HOST_4K.mp4
                      </div>
                      <div className="h-5 w-[38%] rounded-[2px] border border-[#e0a130] bg-[#2a4a6b] px-2 font-mono text-[9px] leading-5 text-[#ffffff] truncate">
                        B002_GUEST_4K.mp4
                      </div>
                      <div className="h-5 w-[24%] rounded-[2px] border border-[#4a7eb1] bg-[#243f5c] px-2 font-mono text-[9px] leading-5 text-[#dce9f7] truncate">
                        C003_WIDE.mp4
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[34px_1fr] items-center gap-2">
                    <span className="font-mono text-[9.5px] font-semibold text-[#3fc194]">A1</span>
                    <div className="flex h-6 items-center gap-1 rounded-[2px] bg-[#13161b] px-1">
                      <div className="flex h-4 w-[96%] items-center gap-[2px] overflow-hidden rounded-[2px] border border-[#328067] bg-[#183b31] px-2">
                        {[38, 65, 82, 44, 70, 90, 52, 30, 62, 78, 86, 48, 35, 72, 92, 60, 42, 68, 80, 50, 36, 74, 88, 56, 40, 64, 76, 46].map(
                          (h, idx) => (
                            <span
                              key={idx}
                              className="w-[3px] shrink-0 bg-[#48c99d]/80"
                              style={{ height: `${h}%` }}
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Modules Grid */}
      <section id="modules" className="border-b border-[#222730] bg-[#0c0e11]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#e0a130]">
                INTEGRATED PRODUCTION SUITE
              </p>
              <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-[#f2f4f8]">
                Every stage of post-production, built into one workspace.
              </h2>
            </div>
            <p className="max-w-md text-[13px] text-[#8d96a5]">
              No consumer templates, no bloated dashboards. Precision controls modeled on broadcast
              editing standards.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {modules.map(mod => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.code}
                  className="rounded-[4px] border border-[#222730] bg-[#111317] p-5 transition-colors hover:border-[#353d4c]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-[#2a303c] bg-[#181b21] text-[#e0a130]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-[10px] tracking-[0.12em] text-[#687080]">
                      {mod.code}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-[#eceef2]">{mod.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#8d96a5]">{mod.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Architecture & Security Bar */}
      <section id="architecture" className="border-b border-[#222730]">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex gap-3.5">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#e0a130]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#eceef2]">
                  Private Storage & RLS Security
                </h3>
                <p className="mt-1 text-[12.5px] text-[#8d96a5]">
                  Every source clip, brand logo and rendered export stays locked inside private
                  Supabase buckets with short-lived signed URLs and role-based PostgreSQL policies.
                </p>
              </div>
            </div>
            <div className="flex gap-3.5">
              <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[#2d9b78]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#eceef2]">
                  Non-Destructive Timeline Architecture
                </h3>
                <p className="mt-1 text-[12.5px] text-[#8d96a5]">
                  Original source files are never altered. Splits, trims, color grades, overlays and
                  captions persist cleanly to PostgreSQL edit sessions.
                </p>
              </div>
            </div>
            <div className="flex gap-3.5">
              <Sliders className="mt-0.5 h-5 w-5 shrink-0 text-[#5e96cc]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#eceef2]">
                  Dedicated FFmpeg Render Pipeline
                </h3>
                <p className="mt-1 text-[12.5px] text-[#8d96a5]">
                  Heavy rendering runs asynchronously on dedicated containerized workers with atomic
                  job claiming, retry protection and output validation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-3 px-5 py-8 text-[11.5px] text-[#687080] sm:flex-row sm:px-8">
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold tracking-[0.14em] text-[#9aa2b1]">
            DRIX STUDIO
          </span>
          <span>·</span>
          <span>Professional Video, Podcast & Audio Production</span>
        </div>
        <Link href="/login" className="font-mono text-[11px] text-[#e0a130] hover:underline">
          OPERATOR SIGN IN →
        </Link>
      </footer>
    </div>
  );
}

export default async function HomePage() {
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
  const draftProjects = projectList.filter(p => p.status === "draft").length;
  const queuedOrRunningJobs = jobList.filter(j => ["queued", "running"].includes(j.status)).length;
  const completedJobs = jobList.filter(j => j.status === "succeeded");

  const projectMap = new Map(projectList.map(p => [p.id, p.name]));
  const assetCountByProject = new Map<string, number>();
  for (const a of assetList) {
    assetCountByProject.set(a.project_id, (assetCountByProject.get(a.project_id) ?? 0) + 1);
  }

  // Generate signed download URLs for completed exports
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

  const firstProjectId = projectList[0]?.id;

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Production Dashboard"
      sectionSubtitle="Active timelines, media storage, render jobs and studio workspaces"
      actions={
        <>
          <Link
            href="/media"
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2c323e] bg-[#16191e] px-3 text-[12px] font-medium text-[#dce0e8] hover:border-[#3e4656]"
          >
            <Upload className="h-3.5 w-3.5 text-[#9aa2b1]" />
            <span className="hidden sm:inline">Import Media</span>
          </Link>
          <Link
            href="/projects?new=1"
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
          </Link>
        </>
      }
    >
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* Top Real Telemetry Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#8d96a5]">
              <span>Productions</span>
              <FolderKanban className="h-3.5 w-3.5 text-[#e0a130]" />
            </div>
            <div className="mt-2 font-mono text-[24px] font-semibold text-[#f2f4f8]">
              {projectList.length}
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-[#767f90]">
              {activeProjects} active · {draftProjects} draft
            </div>
          </div>

          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#8d96a5]">
              <span>Source Media</span>
              <HardDrive className="h-3.5 w-3.5 text-[#5e96cc]" />
            </div>
            <div className="mt-2 font-mono text-[24px] font-semibold text-[#f2f4f8]">
              {assetList.length}
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-[#767f90]">
              {formatBytes(totalStorageBytes)} stored privately
            </div>
          </div>

          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#8d96a5]">
              <span>Render Queue</span>
              <Clock className="h-3.5 w-3.5 text-[#e0a130]" />
            </div>
            <div className="mt-2 font-mono text-[24px] font-semibold text-[#f2f4f8]">
              {queuedOrRunningJobs}
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-[#767f90]">
              {completedJobs.length} verified MP4 export{completedJobs.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#8d96a5]">
              <span>Storage Quota</span>
              <span className="font-mono text-[10px] text-[#9aa2b1]">{storagePercent}%</span>
            </div>
            <div className="mt-2 font-mono text-[20px] font-semibold text-[#f2f4f8]">
              {formatBytes(totalStorageBytes)}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[1px] bg-[#1e222a]">
              <div
                className="h-full bg-[#e0a130]"
                style={{ width: `${Math.max(2, storagePercent)}%` }}
              />
            </div>
            <div className="mt-1 font-mono text-[10px] text-[#687080]">
              of {formatBytes(entitlements.limits.storageBytes)} ({entitlements.name})
            </div>
          </div>
        </section>

        {/* Main Two-Column Production Deck */}
        <div className="grid gap-5 xl:grid-cols-[1.55fr_0.95fr]">
          {/* Left: Recent Projects + Quick Studio Workspaces */}
          <div className="space-y-5">
            {/* Projects Table */}
            <section className="rounded-[4px] border border-[#222730] bg-[#111317]">
              <div className="flex items-center justify-between border-b border-[#222730] px-4 py-3">
                <div>
                  <h2 className="text-[13.5px] font-semibold text-[#eceef2]">Recent Productions</h2>
                  <p className="text-[11px] text-[#7c8494]">
                    Jump straight into the NLE timeline, audio desk or podcast switcher
                  </p>
                </div>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#e0a130] hover:underline"
                >
                  All projects <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {projectsError ? (
                <div className="p-6 text-[12.5px] text-[#f3a8a8]">
                  Could not load projects: {projectsError.message}
                </div>
              ) : projectList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#222730] bg-[#14171c] font-mono text-[10px] uppercase tracking-wider text-[#7c8494]">
                        <th className="px-4 py-2.5 font-medium">Project</th>
                        <th className="px-3 py-2.5 font-medium">Format</th>
                        <th className="px-3 py-2.5 font-medium">Media</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                        <th className="px-3 py-2.5 font-medium">Updated</th>
                        <th className="px-4 py-2.5 text-right font-medium">Open In</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1d2129] text-[12.5px]">
                      {projectList.slice(0, 8).map(project => {
                        const { specs } = parseProjectDescription(project.description);
                        const mediaCount = assetCountByProject.get(project.id) ?? 0;
                        return (
                          <tr key={project.id} className="hover:bg-[#161a20]">
                            <td className="px-4 py-3">
                              <Link
                                href={`/editor/${project.id}`}
                                className="font-medium text-[#eceef2] hover:text-[#f0b94e]"
                              >
                                {project.name}
                              </Link>
                              <div className="mt-0.5 text-[11px] text-[#7c8494]">
                                {PROJECT_TYPE_LABELS[specs.type]}
                              </div>
                            </td>
                            <td className="px-3 py-3 font-mono text-[11px] text-[#9aa2b1]">
                              {specs.resolution.toUpperCase()} · {specs.fps}p · {specs.aspectRatio}
                            </td>
                            <td className="px-3 py-3 font-mono text-[11px] text-[#9aa2b1]">
                              {mediaCount} file{mediaCount === 1 ? "" : "s"}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                                  project.status === "active"
                                    ? "border-[#255745] bg-[#12261f] text-[#4ad0a0]"
                                    : project.status === "archived"
                                      ? "border-[#343a46] bg-[#1a1e25] text-[#8d96a5]"
                                      : "border-[#5e4823] bg-[#241d11] text-[#f0b94e]"
                                }`}
                              >
                                {project.status}
                              </span>
                            </td>
                            <td className="px-3 py-3 font-mono text-[11px] text-[#7c8494]">
                              {formatRelativeDate(project.updated_at)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Link
                                  href={`/editor/${project.id}`}
                                  className="rounded-[2px] border border-[#323846] bg-[#1b2028] px-2.5 py-1 text-[11px] font-medium text-[#eceef2] hover:border-[#e0a130] hover:text-[#f0b94e]"
                                >
                                  Editor
                                </Link>
                                <Link
                                  href={`/audio?project=${project.id}`}
                                  className="rounded-[2px] border border-[#262b34] bg-[#14171c] px-2 py-1 text-[11px] text-[#9aa2b1] hover:text-[#eceef2]"
                                >
                                  Audio
                                </Link>
                                <Link
                                  href={`/shorts?project=${project.id}`}
                                  className="rounded-[2px] border border-[#262b34] bg-[#14171c] px-2 py-1 text-[11px] text-[#9aa2b1] hover:text-[#eceef2]"
                                >
                                  Shorts
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#2b313d] bg-[#16191f] text-[#e0a130]">
                    <Film className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-[14px] font-semibold text-[#eceef2]">
                    No productions created yet
                  </h3>
                  <p className="mt-1 max-w-sm text-[12px] text-[#8d96a5]">
                    Create your first project to upload footage, build a timeline and render MP4
                    masters.
                  </p>
                  <Link
                    href="/projects?new=1"
                    className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-4 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create First Project
                  </Link>
                </div>
              )}
            </section>

            {/* Studio Workspaces Direct Access */}
            <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[13.5px] font-semibold text-[#eceef2]">Studio Workspaces</h2>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#687080]">
                  DIRECT LAUNCH
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    href: firstProjectId ? `/editor/${firstProjectId}` : "/editor",
                    icon: Film,
                    title: "Video Editor",
                    desc: "Multi-track NLE, color, overlays & export",
                    tint: "text-[#5e96cc]"
                  },
                  {
                    href: "/audio",
                    icon: AudioLines,
                    title: "Audio Studio",
                    desc: "Live EQ, compressor, VU meter & WAV bounce",
                    tint: "text-[#3fc194]"
                  },
                  {
                    href: "/podcast",
                    icon: Mic2,
                    title: "Podcast Studio",
                    desc: "Multi-cam switching & speaker lower thirds",
                    tint: "text-[#e0a130]"
                  },
                  {
                    href: "/shorts",
                    icon: Scissors,
                    title: "Shorts Factory",
                    desc: "9:16 reframing & audio-peak highlights",
                    tint: "text-[#e0a130]"
                  },
                  {
                    href: "/brand",
                    icon: Palette,
                    title: "Brand Library",
                    desc: "Transparent logos, presets & watermarks",
                    tint: "text-[#b8894c]"
                  },
                  {
                    href: "/publishing",
                    icon: Send,
                    title: "Publishing Centre",
                    desc: "Export packages & distribution queue",
                    tint: "text-[#9aa2b1]"
                  }
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      className="group flex items-start gap-3 rounded-[3px] border border-[#222730] bg-[#15181e] p-3 transition-colors hover:border-[#3b4352] hover:bg-[#191d24]"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-[#282e3a] bg-[#0e1014]">
                        <Icon className={`h-4 w-4 ${item.tint}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[#eceef2] group-hover:text-[#f0b94e]">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#7c8494]">
                          {item.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Live Render Queue & Recent Exports */}
          <div className="space-y-5">
            <section className="rounded-[4px] border border-[#222730] bg-[#111317]">
              <div className="flex items-center justify-between border-b border-[#222730] px-4 py-3">
                <div>
                  <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
                    Render Queue & Exports
                  </h2>
                  <p className="text-[11px] text-[#7c8494]">
                    Live FFmpeg jobs from your Supabase render pipeline
                  </p>
                </div>
                <Link
                  href="/publishing"
                  className="font-mono text-[10.5px] text-[#9aa2b1] hover:text-[#eceef2]"
                >
                  Deliver →
                </Link>
              </div>

              {jobList.length > 0 ? (
                <div className="divide-y divide-[#1d2129]">
                  {jobList.map(job => {
                    const dl = exportDownloadMap.get(job.id);
                    return (
                      <div key={job.id} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-medium text-[#eceef2]">
                              {projectMap.get(job.project_id) ?? "Project Export"}
                            </div>
                            <div className="mt-0.5 font-mono text-[10.5px] text-[#767f90]">
                              {formatRelativeDate(job.created_at)}
                              {job.output_size_bytes ? ` · ${formatBytes(job.output_size_bytes)}` : ""}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {job.status === "succeeded" ? (
                              <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#255745] bg-[#12261f] px-1.5 py-0.5 font-mono text-[10px] text-[#4ad0a0]">
                                <CheckCircle2 className="h-3 w-3" /> READY
                              </span>
                            ) : job.status === "failed" ? (
                              <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#6e2f2f] bg-[#241315] px-1.5 py-0.5 font-mono text-[10px] text-[#f3a8a8]">
                                <XCircle className="h-3 w-3" /> FAILED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#5e4823] bg-[#241d11] px-1.5 py-0.5 font-mono text-[10px] text-[#f0b94e]">
                                <Clock className="h-3 w-3" /> {job.status.toUpperCase()} {job.progress}%
                              </span>
                            )}
                            {dl && (
                              <a
                                href={dl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-[2px] border border-[#343b49] bg-[#1b2028] px-2 py-0.5 text-[11px] font-medium text-[#eceef2] hover:border-[#e0a130]"
                              >
                                <Download className="h-3 w-3" /> MP4
                              </a>
                            )}
                          </div>
                        </div>

                        {["queued", "running"].includes(job.status) && (
                          <div className="mt-2 h-1 w-full overflow-hidden rounded-[1px] bg-[#1e222a]">
                            <div
                              className="h-full bg-[#e0a130] transition-all"
                              style={{ width: `${Math.max(4, job.progress)}%` }}
                            />
                          </div>
                        )}
                        {job.error_message && (
                          <p className="mt-1.5 text-[11px] text-[#e09393]">{job.error_message}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 py-10 text-center">
                  <p className="text-[12.5px] font-medium text-[#9aa2b1]">No exports queued yet</p>
                  <p className="mt-1 text-[11.5px] text-[#687080]">
                    Open any project in the Video Editor and click Export MP4 to start an FFmpeg
                    render job.
                  </p>
                </div>
              )}
            </section>

            {/* Quick Start From Template */}
            <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[13.5px] font-semibold text-[#eceef2]">Quick Production Start</h2>
                <Link
                  href="/templates"
                  className="font-mono text-[10.5px] text-[#e0a130] hover:underline"
                >
                  All templates →
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  { name: "2-Cam Podcast Episode", spec: "1080p · 30 fps · 16:9", href: "/templates" },
                  { name: "Vertical Short / Reel", spec: "1080p · 60 fps · 9:16", href: "/templates" },
                  { name: "4K Documentary Interview", spec: "4K UHD · 24 fps · 16:9", href: "/templates" }
                ].map(tpl => (
                  <Link
                    key={tpl.name}
                    href={tpl.href}
                    className="flex items-center justify-between rounded-[3px] border border-[#222730] bg-[#15181e] px-3 py-2.5 hover:border-[#3a4250]"
                  >
                    <div>
                      <div className="text-[12.5px] font-medium text-[#eceef2]">{tpl.name}</div>
                      <div className="font-mono text-[10px] text-[#767f90]">{tpl.spec}</div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#7c8494]" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
