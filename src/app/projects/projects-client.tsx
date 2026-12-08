"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AudioLines,
  Film,
  FolderPlus,
  Mic2,
  Plus,
  Scissors,
  Search,
  Trash2,
  X
} from "lucide-react";
import { createProject, deleteProject, updateProjectStatus } from "@/app/auth/actions";
import {
  parseProjectDescription,
  PROJECT_TYPE_LABELS,
  type ProjectType
} from "@/lib/types";
import { formatRelativeDate } from "@/lib/timecode";

export type ProjectSummary = {
  id: string;
  name: string;
  description: string;
  status: "draft" | "active" | "archived";
  updated_at: string;
  created_at: string;
  mediaCount: number;
};

export function ProjectsClient({
  projects,
  initialShowCreate = false,
  error,
  created
}: {
  projects: ProjectSummary[];
  initialShowCreate?: boolean;
  error?: string;
  created?: boolean;
}) {
  const [showCreate, setShowCreate] = useState(initialShowCreate || projects.length === 0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft" | "archived">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | ProjectType>("all");
  const [selectedType, setSelectedType] = useState<ProjectType>("video");
  const [aspectRatio, setAspectRatio] = useState("16:9");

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
    <div className="mx-auto max-w-[1440px] space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-4 py-2.5 text-[12.5px] text-[#f3a8a8]"
        >
          {error}
        </div>
      )}
      {created && (
        <div
          role="status"
          className="rounded-[3px] border border-[#2a5946] bg-[#11241c] px-4 py-2.5 text-[12.5px] text-[#8be0be]"
        >
          Project created and saved to Supabase. Ready for media import and editing.
        </div>
      )}

      {/* Create Project Panel */}
      {showCreate && (
        <section className="rounded-[4px] border border-[#323846] bg-[#111317]">
          <div className="flex items-center justify-between border-b border-[#222730] bg-[#15181e] px-5 py-3">
            <div className="flex items-center gap-2.5">
              <FolderPlus className="h-4 w-4 text-[#e0a130]" />
              <div>
                <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
                  New Production Project
                </h2>
                <p className="text-[11px] text-[#7c8494]">
                  Configure sequence resolution, frame rate, aspect ratio and production workflow
                </p>
              </div>
            </div>
            {projects.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-[#8d96a5] hover:bg-[#232830] hover:text-[#eceef2]"
                aria-label="Close create project panel"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <form action={createProject} className="space-y-4 p-5">
            {/* Project Type Selector Pills */}
            <div>
              <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#8d96a5]">
                Production Type
              </span>
              <input type="hidden" name="project_type" value={selectedType} />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeSelect(type)}
                    className={`rounded-[3px] border px-2.5 py-2 text-left text-[11.5px] font-medium transition-colors cursor-pointer ${
                      selectedType === type
                        ? "border-[#e0a130] bg-[#211c12] text-[#f4d48e]"
                        : "border-[#262b34] bg-[#15181e] text-[#9aa2b1] hover:border-[#394150] hover:text-[#eceef2]"
                    }`}
                  >
                    {PROJECT_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1.5fr_1.5fr_1fr_0.8fr_0.9fr]">
              <label className="block space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#b8bfcc]">
                  Project Name *
                </span>
                <input
                  name="name"
                  required
                  maxLength={120}
                  placeholder="e.g. EP043 — Founder Interview"
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[13px] text-[#eceef2] placeholder:text-[#555c6a] focus:border-[#e0a130] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#b8bfcc]">
                  Production Notes
                </span>
                <input
                  name="description"
                  maxLength={320}
                  placeholder="Client, deliverable notes or shoot date"
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[13px] text-[#eceef2] placeholder:text-[#555c6a] focus:border-[#e0a130] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#b8bfcc]">Resolution</span>
                <select
                  name="resolution"
                  defaultValue="1080p"
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 font-mono text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="1440p">1440p QHD</option>
                  <option value="4k">4K UHD</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#b8bfcc]">Frame Rate</span>
                <select
                  name="fps"
                  defaultValue="30"
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 font-mono text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
                >
                  <option value="24">24 fps</option>
                  <option value="25">25 fps</option>
                  <option value="30">30 fps</option>
                  <option value="50">50 fps</option>
                  <option value="60">60 fps</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11.5px] font-medium text-[#b8bfcc]">Aspect Ratio</span>
                <select
                  name="aspect_ratio"
                  value={aspectRatio}
                  onChange={e => setAspectRatio(e.target.value)}
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 font-mono text-[12px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
                >
                  <option value="16:9">16:9 Landscape</option>
                  <option value="9:16">9:16 Vertical</option>
                  <option value="4:5">4:5 Portrait</option>
                  <option value="1:1">1:1 Square</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#222730] pt-4">
              <button
                type="submit"
                name="launch"
                value="projects"
                className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#323846] bg-[#181b21] px-4 text-[12px] font-medium text-[#dce0e8] hover:border-[#4b5466] cursor-pointer"
              >
                Create & Stay Here
              </button>
              <button
                type="submit"
                name="launch"
                value={selectedType === "podcast" ? "podcast" : selectedType === "audio" ? "audio" : "editor"}
                className="inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-4 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Create & Open Studio
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#222730] bg-[#111317] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#687080]" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search productions…"
              className="h-8 w-56 rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] pl-8 pr-3 text-[12px] text-[#eceef2] placeholder:text-[#5b6270] focus:border-[#e0a130] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-[3px] border border-[#262b34] bg-[#0c0e11] p-0.5 text-[11.5px]">
            {(["all", "active", "draft", "archived"] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-[2px] px-2.5 py-1 capitalize cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#1e232c] font-medium text-[#eceef2]"
                    : "text-[#7c8494] hover:text-[#c7cdd8]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as "all" | ProjectType)}
            aria-label="Filter by project type"
            className="h-8 rounded-[3px] border border-[#262b34] bg-[#0c0e11] px-2.5 text-[11.5px] text-[#c7cdd8] focus:border-[#e0a130] focus:outline-none"
          >
            <option value="all">All types</option>
            {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(type => (
              <option key={type} value={type}>
                {PROJECT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#7c8494]">
            {filtered.length} of {projects.length} shown
          </span>
          {!showCreate && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e0a130] px-3 text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Project
            </button>
          )}
        </div>
      </div>

      {/* Projects Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(project => {
            const { summary, specs } = parseProjectDescription(project.description);
            return (
              <article
                key={project.id}
                className="flex flex-col rounded-[4px] border border-[#222730] bg-[#111317] transition-colors hover:border-[#343b49]"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#1d2129] p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-[2px] border border-[#2c323e] bg-[#171b22] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[#9aa2b1]">
                        {PROJECT_TYPE_LABELS[specs.type]}
                      </span>
                      <span className="font-mono text-[10px] text-[#767f90]">
                        {specs.resolution.toUpperCase()} · {specs.fps}p · {specs.aspectRatio}
                      </span>
                    </div>
                    <h3 className="mt-2 truncate text-[15px] font-semibold text-[#f2f4f8]">
                      <Link href={`/editor/${project.id}`} className="hover:text-[#f0b94e]">
                        {project.name}
                      </Link>
                    </h3>
                    <p className="mt-1 line-clamp-2 min-h-[34px] text-[12px] text-[#8d96a5]">
                      {summary || "No production notes added."}
                    </p>
                  </div>

                  <form action={updateProjectStatus} className="shrink-0">
                    <input type="hidden" name="projectId" value={project.id} />
                    <select
                      name="status"
                      defaultValue={project.status}
                      onChange={e => e.currentTarget.form?.requestSubmit()}
                      aria-label={`Status for ${project.name}`}
                      className={`h-6 rounded-[2px] border px-1.5 font-mono text-[10px] uppercase focus:outline-none cursor-pointer ${
                        project.status === "active"
                          ? "border-[#255745] bg-[#12261f] text-[#4ad0a0]"
                          : project.status === "archived"
                            ? "border-[#343a46] bg-[#1a1e25] text-[#8d96a5]"
                            : "border-[#5e4823] bg-[#241d11] text-[#f0b94e]"
                      }`}
                    >
                      <option value="draft" className="bg-[#111317] text-[#eceef2]">
                        draft
                      </option>
                      <option value="active" className="bg-[#111317] text-[#eceef2]">
                        active
                      </option>
                      <option value="archived" className="bg-[#111317] text-[#eceef2]">
                        archived
                      </option>
                    </select>
                  </form>
                </div>

                {/* Launch Bar */}
                <div className="mt-auto flex items-center justify-between gap-2 bg-[#14171c] px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/editor/${project.id}`}
                      className="inline-flex items-center gap-1 rounded-[2px] bg-[#e0a130] px-2.5 py-1 text-[11px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e]"
                    >
                      <Film className="h-3 w-3" /> Video Editor
                    </Link>
                    <Link
                      href={`/audio?project=${project.id}`}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#2a303c] bg-[#191d24] px-2 py-1 text-[11px] text-[#c7cdd8] hover:border-[#3e4656] hover:text-white"
                    >
                      <AudioLines className="h-3 w-3 text-[#3fc194]" /> Audio
                    </Link>
                    <Link
                      href={`/podcast?project=${project.id}`}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#2a303c] bg-[#191d24] px-2 py-1 text-[11px] text-[#c7cdd8] hover:border-[#3e4656] hover:text-white"
                    >
                      <Mic2 className="h-3 w-3 text-[#e0a130]" /> Podcast
                    </Link>
                    <Link
                      href={`/shorts?project=${project.id}`}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#2a303c] bg-[#191d24] px-2 py-1 text-[11px] text-[#c7cdd8] hover:border-[#3e4656] hover:text-white"
                    >
                      <Scissors className="h-3 w-3 text-[#9aa2b1]" /> Shorts
                    </Link>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="hidden font-mono text-[10px] text-[#687080] sm:inline">
                      {project.mediaCount} media · {formatRelativeDate(project.updated_at)}
                    </span>
                    <form
                      action={deleteProject}
                      onSubmit={e => {
                        if (!confirm(`Delete project "${project.name}" and its timeline?`)) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <input type="hidden" name="projectId" value={project.id} />
                      <button
                        type="submit"
                        title="Delete project"
                        aria-label={`Delete ${project.name}`}
                        className="rounded p-1 text-[#687080] hover:bg-[#2a1718] hover:text-[#ea6868] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[4px] border border-dashed border-[#2d3340] bg-[#111317] px-6 py-12 text-center">
          <p className="text-[13.5px] font-semibold text-[#eceef2]">No matching projects</p>
          <p className="mt-1 text-[12px] text-[#7c8494]">
            {projects.length === 0
              ? "Use the New Production Project panel above to start your first production."
              : "Adjust your search or status filter to view other projects."}
          </p>
        </div>
      )}
    </div>
  );
}
