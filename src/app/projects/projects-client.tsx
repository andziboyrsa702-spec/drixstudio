"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Copy, Film, LayoutGrid, List, Plus, Search, Trash2, X } from "lucide-react";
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

  function handleTypeSelect(nextType: ProjectType) {
    setSelectedType(nextType);
    if (nextType === "social") setAspectRatio("9:16");
    else setAspectRatio("16:9");
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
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

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search projects"
              className="h-9 w-60 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] pl-8.5 pr-3 text-[13px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] p-0.5 text-[12px]">
            {(["all", "active", "draft", "archived"] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-3 py-1 capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-[rgba(255,255,255,0.11)] font-medium text-white"
                    : "text-[#71717a] hover:text-[#f5f5f7]"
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
            className="h-9 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#a1a1aa] focus:border-white/[0.13] focus:outline-none"
          >
            <option value="all">All types</option>
            {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(type => (
              <option key={type} value={type}>
                {PROJECT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === "grid" ? "bg-[rgba(255,255,255,0.11)] text-white" : "text-[#71717a] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="List view"
              aria-label="List view"
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === "list" ? "bg-[rgba(255,255,255,0.11)] text-white" : "text-[#71717a] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
          <span className="text-[12px] text-[#71717a]">
            {filtered.length} of {projects.length}
          </span>
          {!showCreate && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#d11a2a] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New project
            </button>
          )}
        </div>
      </div>

      {/* Resolve-Style Project Grid or Dense Studio List View */}
      {filtered.length > 0 ? (
        viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(project => {
            const { summary, specs } = parseProjectDescription(project.description);
            return (
              <article
                key={project.id}
                className="studio-card group flex flex-col overflow-hidden rounded-lg transition-colors hover:border-white/[0.13]"
              >
                <Link
                  href={`/editor/${project.id}`}
                  className="relative flex aspect-video items-center justify-center overflow-hidden border-b border-[var(--hairline)] bg-[var(--canvas)]"
                >
                  {project.thumbnailUrl && project.thumbnailType === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.thumbnailUrl}
                      alt={project.name}
                      className="h-full w-full object-cover opacity-90 transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : project.thumbnailUrl && project.thumbnailType === "video" ? (
                    <video
                      src={project.thumbnailUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover opacity-90"
                    />
                  ) : (
                    <>
                      <span className="absolute left-3 top-3 h-2.5 w-2.5 border-l border-t border-white/[0.13]" />
                      <span className="absolute right-3 top-3 h-2.5 w-2.5 border-r border-t border-white/[0.13]" />
                      <span className="absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-white/[0.13]" />
                      <span className="absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-white/[0.13]" />
                      <Film className="h-6 w-6 text-[#71717a] transition-colors group-hover:text-[#a1a1aa]" />
                    </>
                  )}
                  <span className="absolute bottom-2 left-2.5 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-[#f5f5f7]">
                    {specs.aspectRatio}
                  </span>
                  <span className="absolute bottom-2 right-2.5 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-[#f5f5f7]">
                    {specs.resolution.toUpperCase()} · {specs.fps}p
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-[14.5px] font-medium text-[#f5f5f7]">
                        <Link href={`/editor/${project.id}`} className="hover:text-white">
                          {project.name}
                        </Link>
                      </h3>
                      <p className="mt-1 line-clamp-2 min-h-[36px] text-[12.5px] text-[#71717a]">
                        {summary || PROJECT_TYPE_LABELS[specs.type]}
                      </p>
                    </div>

                    <form action={updateProjectStatus} className="shrink-0">
                      <input type="hidden" name="projectId" value={project.id} />
                      <select
                        name="status"
                        defaultValue={project.status}
                        onChange={e => e.currentTarget.form?.requestSubmit()}
                        aria-label={`Status for ${project.name}`}
                        className="h-6 rounded border border-white/[0.13] bg-[rgba(255,255,255,0.07)] px-1.5 text-[11px] capitalize text-[#a1a1aa] focus:outline-none cursor-pointer"
                      >
                        <option value="draft">draft</option>
                        <option value="active">active</option>
                        <option value="archived">archived</option>
                      </select>
                    </form>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.09] pt-3">
                    <div className="flex items-center gap-1 text-[12px]">
                      <Link
                        href={`/editor/${project.id}`}
                        className="rounded-md bg-[rgba(255,255,255,0.07)] px-2.5 py-1 font-medium text-white hover:bg-[rgba(255,255,255,0.07)]"
                      >
                        Editor
                      </Link>
                      <Link
                        href={`/audio?project=${project.id}`}
                        className="rounded-md px-2 py-1 text-[#a1a1aa] hover:bg-[rgba(255,255,255,0.07)] hover:text-white"
                      >
                        Audio
                      </Link>
                      <Link
                        href={`/podcast?project=${project.id}`}
                        className="rounded-md px-2 py-1 text-[#a1a1aa] hover:bg-[rgba(255,255,255,0.07)] hover:text-white"
                      >
                        Podcast
                      </Link>
                      <Link
                        href={`/shorts?project=${project.id}`}
                        className="rounded-md px-2 py-1 text-[#a1a1aa] hover:bg-[rgba(255,255,255,0.07)] hover:text-white"
                      >
                        Shorts
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-[#71717a]">
                        {project.mediaCount} · {formatRelativeDate(project.updated_at)}
                      </span>
                      <form action={duplicateProject}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <button
                          type="submit"
                          title="Duplicate project"
                          aria-label={`Duplicate ${project.name}`}
                          className="rounded p-1 text-[#71717a] hover:bg-[rgba(255,255,255,0.07)] hover:text-white cursor-pointer"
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
                          className="rounded p-1 text-[#71717a] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#ff453a] cursor-pointer"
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
                      <Link href={`/editor/${project.id}`} className="truncate font-medium text-white hover:underline">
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
