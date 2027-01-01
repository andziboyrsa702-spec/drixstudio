"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { AudioLines, Copy, Film, LayoutGrid, List, Mic2, Play, Plus, Scissors, Search, Trash2, Upload, X } from "lucide-react";
import { createProject, deleteProject, duplicateProject, updateProjectStatus } from "@/app/auth/actions";
import { parseProjectDescription, PROJECT_TYPE_LABELS, type ProjectType } from "@/lib/types";
import { formatRelativeDate } from "@/lib/timecode";

export type ProjectSummary = {
  id: string;
  name: string;
  description: string;
  status: "draft" | "active" | "archived";
  updated_at: string;
  created_at: string;
  mediaCount: number;
  thumbnailUrl?: string | null;
  thumbnailType?: "video" | "image" | null;
};

function CreateProjectSubmitButtons({ selectedType }: { selectedType: ProjectType }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.09] pt-4">
      <button
        type="submit"
        name="launch"
        value="projects"
        disabled={pending}
        className="studio-keycap inline-flex h-9 items-center rounded-md px-4 text-[12.5px] font-medium text-[#f5f5f7] hover:text-white disabled:opacity-45 cursor-pointer"
      >
        {pending ? "Creating…" : "Create only"}
      </button>
      <button
        type="submit"
        name="launch"
        value={
          selectedType === "podcast"
            ? "podcast"
            : selectedType === "audio"
              ? "audio"
              : "editor"
        }
        disabled={pending}
        className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-45 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        {pending ? "Opening studio…" : "Create & open"}
      </button>
    </div>
  );
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function statusPillClass(status: ProjectSummary["status"]): string {
  if (status === "active") return "text-[#6ee7a0]";
  if (status === "draft") return "text-[#f4cd7a]";
  return "text-[#a1a1aa]";
}

export function NewProjectHeaderButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("drix:new-project"))}
      className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3 text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] transition hover:brightness-110 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      New project
    </button>
  );
}

export function ProjectsClient({
  projects,
  initialShowCreate = false,
  error,
  created,
  initialPreferences
}: {
  projects: ProjectSummary[];
  initialShowCreate?: boolean;
  error?: string;
  created?: boolean;
  initialPreferences: { defaultResolution: string; defaultFps: number; defaultAspect: string };
}) {
  const [showCreate, setShowCreate] = useState(initialShowCreate || projects.length === 0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft" | "archived">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | ProjectType>("all");
  const [selectedType, setSelectedType] = useState<ProjectType>("video");
  const [aspectRatio, setAspectRatio] = useState(initialPreferences.defaultAspect);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const onOpenCreate = () => {
      setShowCreate(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("drix:new-project", onOpenCreate);
    return () => window.removeEventListener("drix:new-project", onOpenCreate);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(project => {
      if (statusFilter !== "all" && project.status !== statusFilter) return false;
      const { summary, specs } = parseProjectDescription(project.description);
      if (typeFilter !== "all" && specs.type !== typeFilter) return false;
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        summary.toLowerCase().includes(q) ||
        PROJECT_TYPE_LABELS[specs.type].toLowerCase().includes(q)
      );
    });
  }, [projects, query, statusFilter, typeFilter]);

  const isUnfiltered = !query.trim() && statusFilter === "all" && typeFilter === "all";
  const heroProject = isUnfiltered && projects.length > 0 ? projects[0] : null;
  const gridProjects = heroProject && filtered.length > 1 ? filtered.slice(1) : heroProject ? [] : filtered;

  function handleTypeSelect(nextType: ProjectType) {
    setSelectedType(nextType);
    if (nextType === "social") setAspectRatio("9:16");
    else setAspectRatio("16:9");
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-[18px]">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-4 py-3 text-[13px] text-[#ff453a]"
        >
          {error}
        </div>
      )}
      {created && (
        <div
          role="status"
          className="rounded-lg border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-4 py-3 text-[13px] text-[#30d158]"
        >
          Project created and ready for media ingest.
        </div>
      )}

      {/* New Project Sheet */}
      {showCreate && (
        <section className="studio-panel rounded-md border border-white/[0.09]">
          <div className="flex items-center justify-between border-b border-white/[0.09] px-6 py-4">
            <div>
              <h2 className="text-[14.5px] font-medium text-white">New project</h2>
              <p className="mt-0.5 text-[12px] text-[#71717a]">
                Configure format, resolution and frame rate for your sequence
              </p>
            </div>
            {projects.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md p-1.5 text-[#71717a] hover:bg-[rgba(255,255,255,0.07)] hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <form action={createProject} className="space-y-5 p-6">
            <div>
              <span className="mb-2 block text-[12px] font-medium text-[#a1a1aa]">
                Production type
              </span>
              <input type="hidden" name="project_type" value={selectedType} />
              <div className="flex flex-wrap gap-2">
                {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeSelect(type)}
                    className={`rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                      selectedType === type
                        ? "border-[#ff3746]/50 bg-[#d11a2a] text-white hover:bg-[#d11a2a]"
                        : "border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[#a1a1aa] hover:border-white/[0.13] hover:text-white"
                    }`}
                  >
                    {PROJECT_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1.5fr_1.5fr_1fr_0.8fr_0.9fr]">
              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#a1a1aa]">Project name</span>
                <input
                  name="name"
                  required
                  maxLength={120}
                  placeholder="Episode 04 — Studio Cut"
                  className="h-9 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3 text-[13px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#a1a1aa]">Notes</span>
                <input
                  name="description"
                  maxLength={320}
                  placeholder="Optional shoot or client notes"
                  className="h-9 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3 text-[13px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#a1a1aa]">Resolution</span>
                <select
                  name="resolution"
                  defaultValue={initialPreferences.defaultResolution}
                  className="h-9 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 font-mono text-[12px] text-white focus:border-white/[0.13] focus:outline-none"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p FHD</option>
                  <option value="1440p">1440p QHD</option>
                  <option value="4k">4K UHD</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#a1a1aa]">Frame rate</span>
                <select
                  name="fps"
                  defaultValue={String(initialPreferences.defaultFps)}
                  className="h-9 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 font-mono text-[12px] text-white focus:border-white/[0.13] focus:outline-none"
                >
                  <option value="24">24 fps</option>
                  <option value="25">25 fps</option>
                  <option value="30">30 fps</option>
                  <option value="50">50 fps</option>
                  <option value="60">60 fps</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#a1a1aa]">Aspect</span>
                <select
                  name="aspect_ratio"
                  value={aspectRatio}
                  onChange={e => setAspectRatio(e.target.value)}
                  className="h-9 w-full rounded-md border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-2.5 font-mono text-[12px] text-white focus:border-white/[0.13] focus:outline-none"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="4:5">4:5</option>
                  <option value="1:1">1:1</option>
                </select>
              </label>
            </div>

            <CreateProjectSubmitButtons selectedType={selectedType} />
          </form>
        </section>
      )}

      {/* Hero Continue Editing Card */}
      {heroProject && (() => {
        const { summary, specs } = parseProjectDescription(heroProject.description);
        return (
          <section className="grid grid-cols-1 overflow-hidden rounded-[18px] border border-white/[0.06] bg-[#1a1316] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.53)] lg:h-[292px] lg:grid-cols-[minmax(0,600px)_1fr]">
            <div className="relative min-h-[220px] overflow-hidden bg-[var(--canvas)] lg:min-h-0">
              {heroProject.thumbnailUrl && heroProject.thumbnailType === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroProject.thumbnailUrl}
                  alt={heroProject.name}
                  className="h-full w-full object-cover"
                />
              ) : heroProject.thumbnailUrl && heroProject.thumbnailType === "video" ? (
                <video
                  src={heroProject.thumbnailUrl}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col items-center justify-center gap-2.5"
                  style={{ background: "radial-gradient(circle, rgba(58,22,32,0.75), #0a0708 72%)" }}
                >
                  <Film className="h-8 w-8 text-[#a1a1aa]" />
                  <span className="text-[12px] text-[#a1a1aa]">No media yet</span>
                  <Link href={`/media?project=${heroProject.id}`} className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[11.5px] font-medium text-white">
                    <Upload className="h-3.5 w-3.5" /> Import media
                  </Link>
                </div>
              )}
              <Link
                href={`/editor/${heroProject.id}`}
                aria-label={`Open ${heroProject.name} in Video Editor`}
                className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-md transition hover:scale-105 hover:bg-black/60"
              >
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </Link>
              <div className="pointer-events-none absolute bottom-3.5 left-3.5 flex items-center gap-2">
                <span className="rounded-[7px] bg-black/65 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">{specs.aspectRatio}</span>
                <span className="rounded-[7px] bg-black/65 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">{specs.resolution.toUpperCase()} · {specs.fps}p</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 bg-[linear-gradient(120deg,#2a1219,#161012_70%)] px-[30px] py-[26px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ff7a8c]">Continue editing</span>
                <form action={updateProjectStatus} className="shrink-0">
                  <input type="hidden" name="projectId" value={heroProject.id} />
                  <select
                    name="status"
                    defaultValue={heroProject.status}
                    onChange={e => e.currentTarget.form?.requestSubmit()}
                    aria-label={`Status for ${heroProject.name}`}
                    className={`h-7 rounded-full border-0 bg-white/[0.06] px-2.5 text-[11.5px] font-medium capitalize focus:outline-none cursor-pointer ${statusPillClass(heroProject.status)}`}
                  >
                    <option value="active" className="text-black">● Active</option>
                    <option value="draft" className="text-black">● Draft</option>
                    <option value="archived" className="text-black">● Archived</option>
                  </select>
                </form>
              </div>

              <div>
                <h2 className="truncate text-[26px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[28px]">
                  <Link href={`/projects/${heroProject.id}`} className="hover:underline">
                    {heroProject.name}
                  </Link>
                </h2>
                <p className="mt-1.5 line-clamp-2 max-w-[520px] text-[13px] leading-relaxed text-[#a1a1aa]">
                  {summary || PROJECT_TYPE_LABELS[specs.type]}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-7 gap-y-2 pt-1">
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">RESOLUTION</span>
                  <b className="text-[15px] font-semibold text-white">{specs.resolution === "4k" ? "4K UHD" : specs.resolution.toUpperCase()}</b>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">FRAME RATE</span>
                  <b className="text-[15px] font-semibold text-white">{specs.fps} fps</b>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">ITEMS</span>
                  <b className="text-[15px] font-semibold text-white tabular-nums">{heroProject.mediaCount}</b>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.06em] text-[#a1a1aa]">UPDATED</span>
                  <b className="text-[15px] font-semibold text-white">{formatShortDate(heroProject.updated_at)}</b>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                <Link
                  href={`/editor/${heroProject.id}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3.5 text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] hover:brightness-110"
                >
                  <Film className="h-3.5 w-3.5" /> Open in Editor
                </Link>
                <Link href={`/projects/${heroProject.id}`} className="studio-keycap inline-flex h-8 items-center rounded-[9px] px-3 text-[12px] text-white">Production workspace</Link>
                <Link href={`/audio?project=${heroProject.id}`} className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium text-[#f5f5f7]">
                  <AudioLines className="h-3.5 w-3.5" /> Audio
                </Link>
                <Link href={`/podcast?project=${heroProject.id}`} className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium text-[#f5f5f7]">
                  <Mic2 className="h-3.5 w-3.5" /> Podcast
                </Link>
                <Link href={`/shorts?project=${heroProject.id}`} className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium text-[#f5f5f7]">
                  <Scissors className="h-3.5 w-3.5" /> Shorts
                </Link>
                <div className="ml-auto flex items-center gap-1">
                  <form action={duplicateProject}>
                    <input type="hidden" name="projectId" value={heroProject.id} />
                    <button type="submit" title="Make a version copy" aria-label={`Duplicate ${heroProject.name}`} className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </form>
                  <form action={deleteProject} onSubmit={e => { if (!confirm(`Delete project "${heroProject.name}"?`)) e.preventDefault(); }}>
                    <input type="hidden" name="projectId" value={heroProject.id} />
                    <button type="submit" title="Delete project" aria-label={`Delete ${heroProject.name}`} className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-[#ff4d63] cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex h-9 w-full max-w-[300px] items-center gap-2 rounded-[11px] bg-[#0b0809] px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.11)] focus-within:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search projects"
              aria-label="Search projects"
              className="w-full border-0 bg-transparent text-[12.5px] text-white placeholder:text-[#71717a] focus:outline-none"
            />
          </label>

          <div className="inline-flex items-center gap-[2px] rounded-[11px] border border-white/[0.11] bg-white/[0.04] p-[3px] text-[12px]">
            {(["all", "active", "draft", "archived"] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`h-7 rounded-[8px] px-3 capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-white/[0.11] font-medium text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.18)]"
                    : "text-[#a1a1aa] hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as "all" | ProjectType)}
            aria-label="Filter by type"
            className="h-9 rounded-full border border-white/[0.10] bg-white/[0.06] px-3.5 text-[12px] text-[#f5f5f7] focus:border-white/[0.20] focus:outline-none cursor-pointer"
          >
            <option value="all" className="text-black">All types</option>
            {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(type => (
              <option key={type} value={type} className="text-black">
                {PROJECT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[12px] text-[#a1a1aa] tabular-nums">
            {filtered.length} of {projects.length} · Recently updated
          </span>
          <div className="inline-flex items-center gap-[2px] rounded-[11px] border border-white/[0.11] bg-white/[0.04] p-[3px]">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
              className={`flex h-7 w-7 items-center justify-center rounded-[8px] cursor-pointer ${
                viewMode === "grid" ? "bg-white/[0.12] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="List view"
              aria-label="List view"
              className={`flex h-7 w-7 items-center justify-center rounded-[8px] cursor-pointer ${
                viewMode === "list" ? "bg-white/[0.12] text-white" : "text-[#a1a1aa] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Project Grid (plus trailing dashed New Project card) or List View */}
      {filtered.length > 0 ? (
        viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {gridProjects.map(project => {
            const { summary, specs } = parseProjectDescription(project.description);
            return (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-[18px] border border-white/[0.06] bg-[#1a1316] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.53)] transition-colors hover:border-white/[0.18]"
              >
                <div className="relative flex h-[166px] items-center justify-center overflow-hidden bg-[#0a0708]">
                  {project.thumbnailUrl && project.thumbnailType === "image" ? (
                    <Link href={`/editor/${project.id}`} className="block h-full w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={project.thumbnailUrl}
                        alt={project.name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </Link>
                  ) : project.thumbnailUrl && project.thumbnailType === "video" ? (
                    <Link href={`/editor/${project.id}`} className="block h-full w-full">
                      <video
                        src={project.thumbnailUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-2.5"
                      style={{ background: "radial-gradient(circle, #3a1620, #0a0708 70%)" }}
                    >
                      <Film className="h-[30px] w-[30px] text-[#f6f2f3]" />
                      <span className="text-[12px] text-[#aea1a5]">No media yet</span>
                      <Link
                        href={`/media?project=${project.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] transition hover:bg-white/[0.12]"
                      >
                        <Upload className="h-3.5 w-3.5" /> Import media
                      </Link>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between">
                    <span className="rounded-[7px] bg-black/65 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {specs.aspectRatio}
                    </span>
                    <span className="rounded-[7px] bg-black/65 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {specs.resolution.toUpperCase()} · {specs.fps}p
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="min-w-0 truncate text-[15px] font-semibold text-white">
                      <Link href={`/projects/${project.id}`} className="hover:underline">
                        {project.name}
                      </Link>
                    </h3>
                    <form action={updateProjectStatus} className="shrink-0">
                      <input type="hidden" name="projectId" value={project.id} />
                      <select
                        name="status"
                        defaultValue={project.status}
                        onChange={e => e.currentTarget.form?.requestSubmit()}
                        aria-label={`Status for ${project.name}`}
                        className={`h-7 rounded-full border-0 bg-white/[0.06] px-2 text-[11px] font-medium capitalize focus:outline-none cursor-pointer ${statusPillClass(project.status)}`}
                      >
                        <option value="draft" className="text-black">● Draft</option>
                        <option value="active" className="text-black">● Active</option>
                        <option value="archived" className="text-black">● Archived</option>
                      </select>
                    </form>
                  </div>

                  <p className="truncate text-[12px] text-[#a1a1aa]">
                    {summary || `${PROJECT_TYPE_LABELS[specs.type]}${project.mediaCount === 0 ? " · Empty draft" : ""}`}
                  </p>

                  <div className="grid grid-cols-4 gap-[2px] rounded-[11px] border border-white/[0.10] bg-white/[0.04] p-[3px] text-[11.5px]">
                    <Link
                      href={`/editor/${project.id}`}
                      className="flex h-7 items-center justify-center rounded-[8px] bg-white/[0.10] font-medium text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.18)]"
                    >
                      Editor
                    </Link>
                    <Link
                      href={`/audio?project=${project.id}`}
                      className="flex h-7 items-center justify-center rounded-[8px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                    >
                      Audio
                    </Link>
                    <Link
                      href={`/podcast?project=${project.id}`}
                      className="flex h-7 items-center justify-center rounded-[8px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                    >
                      Podcast
                    </Link>
                    <Link
                      href={`/shorts?project=${project.id}`}
                      className="flex h-7 items-center justify-center rounded-[8px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                    >
                      Shorts
                    </Link>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
                    <span className="truncate text-[11.5px] text-[#a1a1aa] tabular-nums">
                      {project.mediaCount} item{project.mediaCount === 1 ? "" : "s"} · {formatShortDate(project.updated_at)}
                    </span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <form action={duplicateProject}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <button
                          type="submit"
                          title="Make a version copy"
                          aria-label={`Duplicate ${project.name}`}
                          className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-[7px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form
                        action={deleteProject}
                        onSubmit={e => {
                          if (!confirm(`Delete project "${project.name}"?`)) e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="projectId" value={project.id} />
                        <button
                          type="submit"
                          title="Delete project"
                          aria-label={`Delete ${project.name}`}
                          className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-[7px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-[#ff4d63] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Trailing Dashed New Project Card */}
          <button
            type="button"
            onClick={() => {
              setShowCreate(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex min-h-[300px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[#6a3a45] p-6 text-center transition hover:border-[#ff4d63]/70 cursor-pointer"
            style={{ background: "radial-gradient(circle, rgba(58,22,32,0.34), transparent 70%)" }}
          >
            <Plus className="h-7 w-7 text-[#f5f5f7]" />
            <b className="text-[15px] font-semibold text-white">New project</b>
            <span className="text-[12px] text-[#a1a1aa]">Video, audio, podcast or shorts</span>
          </button>
        </div>
        ) : (
          <div className="studio-panel overflow-hidden rounded-md border border-white/[0.09]">
            <div className="grid grid-cols-[1.6fr_0.9fr_0.8fr_0.7fr_1.2fr] gap-3 border-b border-white/[0.09] bg-[rgba(255,255,255,0.07)] px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#71717a]">
              <span>Project</span>
              <span>Format</span>
              <span>Status</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>
            <div className="divide-y divide-white/[0.08]">
              {filtered.map(project => {
                const { specs } = parseProjectDescription(project.description);
                return (
                  <div
                    key={project.id}
                    className="grid grid-cols-[1.6fr_0.9fr_0.8fr_0.7fr_1.2fr] items-center gap-3 px-4 py-3 text-[12.5px] hover:bg-[rgba(255,255,255,0.07)]"
                  >
                    <div className="min-w-0">
                      <Link href={`/projects/${project.id}`} className="truncate font-medium text-white hover:underline">
                        {project.name}
                      </Link>
                      <div className="text-[11px] text-[#71717a]">
                        {PROJECT_TYPE_LABELS[specs.type]} · {project.mediaCount} assets
                      </div>
                    </div>
                    <span className="font-mono text-[11.5px] text-[#a1a1aa]">
                      {specs.resolution.toUpperCase()} · {specs.fps}p · {specs.aspectRatio}
                    </span>
                    <span className="capitalize text-[12px] text-[#a1a1aa]">{project.status}</span>
                    <span className="text-[11.5px] text-[#71717a]">{formatRelativeDate(project.updated_at)}</span>
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/editor/${project.id}`}
                        className="rounded bg-[rgba(255,255,255,0.07)] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[rgba(255,255,255,0.07)]"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/audio?project=${project.id}`}
                        className="rounded px-2 py-1 text-[11.5px] text-[#a1a1aa] hover:bg-[rgba(255,255,255,0.07)] hover:text-white"
                      >
                        Audio
                      </Link>
                      <form action={duplicateProject}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <button
                          type="submit"
                          title="Duplicate"
                          className="rounded p-1 text-[#71717a] hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form
                        action={deleteProject}
                        onSubmit={e => {
                          if (!confirm(`Delete project "${project.name}"?`)) e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="projectId" value={project.id} />
                        <button
                          type="submit"
                          title="Delete"
                          className="rounded p-1 text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        <div className="rounded-lg border border-dashed border-white/[0.13] bg-[rgba(18,18,24,0.58)] px-6 py-14 text-center">
          <p className="text-[14px] font-medium text-white">No matching projects</p>
          <p className="mt-1 text-[12.5px] text-[#71717a]">
            {projects.length === 0
              ? "Create your first project above to get started."
              : "Adjust your search or status filter."}
          </p>
        </div>
      )}
    </div>
  );
}
