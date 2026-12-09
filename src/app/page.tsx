import Link from "next/link";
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

function PublicStudioLanding() {
  const disciplines = [
    {
      title: "Non-linear video editing",
      summary:
        "Cut multi-track sequences with frame-accurate stepping, non-destructive trim and split controls, Rec.709 color correction, alpha-preserved logo overlays and synchronized SRT/VTT captions.",
      specs: "V1–V2 · A1–A2 · CC · Up to 4K 60 fps"
    },
    {
      title: "Audio engineering & mastering",
      summary:
        "Shape dialogue and broadcast mixes in real time using Web Audio parametric EQ, high-pass rumble filtering, dynamics compression, live RMS/peak metering and offline 48 kHz WAV bouncing.",
      specs: "48 kHz PCM · 3-Band EQ · Dynamics · WAV Export"
    },
    {
      title: "Multi-camera podcast production",
      summary:
        "Assign host, guest and wide camera feeds, cut live between angles with keyboard shortcuts, toggle split-screen or picture-in-picture layouts, apply lower thirds and send sequences directly to the main timeline.",
      specs: "3-Camera Switcher · Split-Screen · Lower Thirds"
    },
    {
      title: "Short-form reframing",
      summary:
        "Scan long-form recordings for vocal energy peaks, reframe speakers for 9:16 vertical, 4:5 portrait or 1:1 square delivery, add opening hooks and review candidate clips individually.",
      specs: "9:16 · 4:5 · 1:1 · Peak Highlight Detection"
    },
    {
      title: "Brand library & private delivery",
      summary:
        "Store transparent PNG logos, brand palettes and raw media inside private project-scoped buckets with row-level security, asynchronous FFmpeg MP4 rendering and signed export downloads.",
      specs: "Private Buckets · RLS · Dedicated FFmpeg Worker"
    }
  ];

  return (
    <div className="min-h-screen bg-[#13161b] text-[#f2f2f2]">
      {/* Minimal Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[#252b37] bg-[#14171d]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 sm:px-10">
          <Link href="/">
            <DrixWordmark />
          </Link>
          <nav className="hidden items-center gap-8 text-[13px] text-[#8a8a8a] md:flex">
            <a href="#disciplines" className="transition-colors hover:text-white">
              Capabilities
            </a>
            <a href="#standards" className="transition-colors hover:text-white">
              Architecture
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-3 py-1.5 text-[13px] text-[#a6a6a6] transition-colors hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563eb] px-4 text-[13px] font-medium text-white hover:bg-[#3b82f6] transition-colors hover:bg-white"
            >
              Open studio
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero — Pure Typography & Restraint */}
      <section className="mx-auto max-w-[1280px] px-6 pb-24 pt-20 sm:px-10 sm:pt-28 lg:pt-36">
        <div className="max-w-[820px]">
          <p className="text-[13px] font-medium text-[#808080]">
            DRIX Studio — Post-production software
          </p>
          <h1 className="mt-5 text-[42px] font-medium leading-[1.04] tracking-[-0.04em] text-white sm:text-[62px] lg:text-[72px]">
            Built for the cutting room.
          </h1>
          <p className="mt-7 max-w-[580px] text-[16px] leading-[1.65] text-[#949494] sm:text-[17.5px]">
            A quiet, unified production environment for video editors, podcast producers and sound
            engineers. Ingest raw media, cut multi-track sequences, master broadcast audio and
            render finished masters without switching tools.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3.5">
            <Link
              href="/login"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563eb] px-6 text-[13.5px] font-medium text-white hover:bg-[#3b82f6] transition-colors hover:bg-white"
            >
              Launch workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#disciplines"
              className="inline-flex h-11 items-center rounded-lg border border-[#343d4f] bg-[#1b2028] px-6 text-[13.5px] font-medium text-[#d8d8d8] transition-colors hover:border-[#404040] hover:text-white"
            >
              Read specifications
            </a>
          </div>
        </div>

        {/* Clean Architectural Specification Strip */}
        <div className="mt-20 grid grid-cols-2 gap-8 border-t border-[#272e3b] pt-10 sm:grid-cols-4">
          <div>
            <div className="text-[12px] text-[#6e6e6e]">Color & Frame</div>
            <div className="mt-1.5 font-mono text-[14px] text-[#e6e6e6]">Rec.709 · 4K 60p</div>
          </div>
          <div>
            <div className="text-[12px] text-[#6e6e6e]">Audio Engine</div>
            <div className="mt-1.5 font-mono text-[14px] text-[#e6e6e6]">48 kHz Web Audio DSP</div>
          </div>
          <div>
            <div className="text-[12px] text-[#6e6e6e]">Delivery Pipeline</div>
            <div className="mt-1.5 font-mono text-[14px] text-[#e6e6e6]">H.264 / AAC FFmpeg</div>
          </div>
          <div>
            <div className="text-[12px] text-[#6e6e6e]">Media Security</div>
            <div className="mt-1.5 font-mono text-[14px] text-[#e6e6e6]">Private RLS Storage</div>
          </div>
        </div>
      </section>

      {/* Editorial Capability Directory (Zero Boxed AI Card Grids) */}
      <section id="disciplines" className="border-t border-[#252b37] bg-[#151921]">
        <div className="mx-auto max-w-[1280px] px-6 py-24 sm:px-10">
          <div className="mb-14 max-w-xl">
            <h2 className="text-[28px] font-medium tracking-[-0.03em] text-white sm:text-[34px]">
              One workspace from raw ingest to final master.
            </h2>
            <p className="mt-3 text-[15px] text-[#8a8a8a]">
              Designed around established post-production conventions — neutral surround, tactile
              controls and non-destructive project persistence.
            </p>
          </div>

          <div className="divide-y divide-[#282f3c] border-t border-[#272e3b]">
            {disciplines.map(item => (
              <div
                key={item.title}
                className="grid gap-4 py-9 md:grid-cols-[0.85fr_1.4fr_0.75fr] md:items-baseline md:gap-10"
              >
                <h3 className="text-[17px] font-medium tracking-[-0.015em] text-[#f2f2f2]">
                  {item.title}
                </h3>
                <p className="text-[14px] leading-[1.7] text-[#949494]">{item.summary}</p>
                <div className="font-mono text-[11.5px] text-[#6e6e6e] md:text-right">
                  {item.specs}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Standards Section */}
      <section id="standards" className="border-t border-[#252b37]">
        <div className="mx-auto max-w-[1280px] px-6 py-24 sm:px-10">
          <div className="grid gap-12 lg:grid-cols-3">
            <div>
              <h3 className="text-[15px] font-medium text-white">Non-destructive by design</h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#8a8a8a]">
                Original camera masters and audio recordings are stored untouched. Every trim,
                split, color grade and caption cue is saved as structured timeline state.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-medium text-white">Isolated project security</h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#8a8a8a]">
                All uploaded media and rendered exports live in private storage buckets accessed
                through short-lived signed URLs and role-checked PostgreSQL policies.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-medium text-white">Dedicated render infrastructure</h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#8a8a8a]">
                Heavy encoding runs asynchronously on a dedicated containerized FFmpeg worker with
                atomic queue claiming, progress reporting and output validation.
              </p>
            </div>
          </div>

          <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-[#272e3b] pt-12 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[22px] font-medium tracking-[-0.025em] text-white">
                Ready to start a production?
              </h2>
              <p className="mt-1 text-[14px] text-[#858585]">
                Sign in with your studio account to create projects and import footage.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563eb] px-5 text-[13px] font-medium text-white hover:bg-[#3b82f6] transition-colors hover:bg-white"
            >
              Open studio
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#252b37]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-6 py-8 text-[12px] text-[#666666] sm:flex-row sm:px-10">
          <span>DRIX STUDIO</span>
          <span>Video · Audio · Podcast · Delivery</span>
        </div>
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
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#2563eb] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#3b82f6] transition-colors hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New project
          </Link>
        </>
      }
    >
      <div className="mx-auto max-w-[1380px] space-y-7">
        {/* Apple Pro-App Studio Hero Banner & Quick-Launch Suite */}
        <section className="studio-panel overflow-hidden rounded-lg border border-[#2c3442] p-6">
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
                className="studio-keycap inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-medium text-[#e0e0e0]"
              >
                Browse templates
              </Link>
              <Link
                href="/projects?new=1"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563eb] px-4 text-[12.5px] font-medium text-white hover:bg-[#3b82f6]"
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
                  className="studio-card group flex flex-col justify-between rounded-md p-3.5 transition-colors hover:border-[#424242]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#374053] bg-[#252b38] text-white">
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
            <div className="rounded-lg border border-[#4a2020] bg-[#1a1010] p-4 text-[13px] text-[#f0a5a5]">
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
                    className="group overflow-hidden rounded-lg border border-[#2a313f] bg-[#1d222b] transition-colors hover:border-[#363636]"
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
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#343d4f] bg-[#1b2028] px-6 py-14 text-center">
              <p className="text-[14px] font-medium text-white">No projects yet</p>
              <p className="mt-1 max-w-sm text-[13px] text-[#7a7a7a]">
                Create your first project to upload source media, cut timelines and render MP4
                exports.
              </p>
              <Link
                href="/projects?new=1"
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563eb] px-4 text-[12.5px] font-medium text-white hover:bg-[#3b82f6]"
              >
                <Plus className="h-3.5 w-3.5" />
                Create project
              </Link>
            </div>
          )}
        </section>

        {/* Render Queue & Recent Exports */}
        <section className="rounded-lg border border-[#2a313f] bg-[#1b2028]">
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
