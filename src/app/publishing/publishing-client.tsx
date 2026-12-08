"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Send
} from "lucide-react";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";

export type ReadyExportItem = {
  id: string;
  projectId: string;
  projectName: string;
  sizeBytes: number | null;
  createdAt: string;
  downloadUrl: string | null;
};

type PlatformStatus = {
  id: string;
  name: string;
  configured: boolean;
  requiredEnv: string;
  uploadUrl: string;
  formatNotes: string;
};

export function PublishingClient({
  exportsList,
  platforms
}: {
  exportsList: ReadyExportItem[];
  platforms: PlatformStatus[];
}) {
  const [selectedExportId, setSelectedExportId] = useState(exportsList[0]?.id ?? "");
  const [title, setTitle] = useState(exportsList[0]?.projectName ?? "");
  const [description, setDescription] = useState("");
  const [hashtags, setHashtags] = useState("#drixstudio #production #video");
  const [visibility, setVisibility] = useState("unlisted");
  const [scheduleAt, setScheduleAt] = useState("");
  const [copied, setCopied] = useState(false);

  const selectedExport = exportsList.find(e => e.id === selectedExportId) ?? exportsList[0] ?? null;

  function buildMetadataKit() {
    return [
      `TITLE: ${title || selectedExport?.projectName || "Untitled Production"}`,
      `VISIBILITY: ${visibility.toUpperCase()}`,
      scheduleAt ? `TARGET SCHEDULE: ${scheduleAt}` : "TARGET SCHEDULE: Immediate",
      "",
      "DESCRIPTION:",
      description || "(Add production summary, timestamps and links)",
      "",
      `TAGS / HASHTAGS: ${hashtags}`
    ].join("\n");
  }

  function downloadMetadataKit() {
    const blob = new Blob([buildMetadataKit()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "publish-kit").replace(/[^a-zA-Z0-9_-]+/g, "_")}_metadata.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyKit() {
    await navigator.clipboard.writeText(buildMetadataKit());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Platform API Connection Matrix */}
      <section className="rounded-xl border border-[#222222] bg-[#121212] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#f2f2f2]">
              Social Distribution Channels
            </h2>
            <p className="text-[11.5px] text-[#7a7a7a]">
              Direct API publishing requires official OAuth credentials. Manual studio export
              packages are always available.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded border border-[#2c2c2c] bg-[#181818] px-2.5 py-1 text-[11px] text-[#9a9a9a]">
            <Info className="h-3 w-3 text-[#a1a1a1]" /> Official API or manual export
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {platforms.map(p => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-md border border-[#242424] bg-[#161616] p-3.5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#f2f2f2]">
                    <Globe className="h-3.5 w-3.5 text-[#f2f2f2]" />
                    {p.name}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${
                      p.configured
                        ? "border-[#333333] bg-[#1c1c1c] text-[#e6e6e6]"
                        : "border-[#383838] bg-[#1c1c1c] text-[#9a9a9a]"
                    }`}
                  >
                    {p.configured ? "OAUTH READY" : "MANUAL MODE"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[#8a8a8a]">{p.formatNotes}</p>
                {!p.configured && (
                  <p className="mt-2 font-mono text-[9.5px] text-[#707070]">
                    Requires env: {p.requiredEnv}
                  </p>
                )}
              </div>
              <a
                href={p.uploadUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex h-7 items-center justify-center gap-1.5 rounded border border-[#2c2c2c] bg-[#1a1a1a] text-[11px] text-[#dedede] hover:border-[#f2f2f2]"
              >
                Open {p.name} Studio <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Main Delivery Composer + Ready Exports */}
      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Validated Exports Ready to Deliver */}
        <section className="rounded-xl border border-[#222222] bg-[#121212]">
          <div className="border-b border-[#222222] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-[#f2f2f2]">
              Validated Master Exports ({exportsList.length})
            </h2>
            <p className="text-[11px] text-[#7a7a7a]">
              Only completed FFmpeg renders stored in private export storage appear here
            </p>
          </div>
          {exportsList.length > 0 ? (
            <div className="divide-y divide-[#1e1e1e]">
              {exportsList.map(exp => {
                const active = selectedExport?.id === exp.id;
                return (
                  <div
                    key={exp.id}
                    onClick={() => {
                      setSelectedExportId(exp.id);
                      setTitle(exp.projectName);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 ${
                      active ? "bg-[#1f1f1f]" : "hover:bg-[#171717]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#e6e6e6]" />
                        <span className="truncate text-[13px] font-medium text-[#f2f2f2]">
                          {exp.projectName}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-[#707070]">
                        MP4 · {formatBytes(exp.sizeBytes)} · {formatRelativeDate(exp.createdAt)}
                      </div>
                    </div>
                    {exp.downloadUrl && (
                      <a
                        href={exp.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#2c2c2c] bg-[#1a1a1a] px-2.5 text-[11px] text-[#f2f2f2] hover:border-[#f2f2f2]"
                      >
                        <Download className="h-3 w-3" /> MP4
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-12 text-center text-[12px] text-[#7a7a7a]">
              No rendered MP4 exports yet. Open a project in the Video Editor and run{" "}
              <strong>Export MP4</strong> to generate a validated master file.
            </div>
          )}
        </section>

        {/* Right: Metadata & Release Package Composer */}
        <section className="rounded-xl border border-[#222222] bg-[#121212] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#222222] pb-3">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-[#f2f2f2]" />
              <h2 className="text-[13.5px] font-semibold text-[#f2f2f2]">
                Release Metadata & Delivery Kit
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyKit()}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#2c2c2c] bg-[#181818] px-2.5 text-[11px] text-[#dedede] hover:border-[#f2f2f2] cursor-pointer"
              >
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy Kit"}
              </button>
              <button
                type="button"
                onClick={downloadMetadataKit}
                className="inline-flex h-7 items-center gap-1 rounded bg-[#f2f2f2] px-3 text-[11px] font-semibold text-[#0a0a0a] hover:bg-[#ffffff] cursor-pointer"
              >
                <FileText className="h-3 w-3" /> Export .TXT Kit
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9a9a9a]">Release Title</span>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Episode or campaign title"
                className="h-9 w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] px-3 text-[12.5px] text-[#f2f2f2] focus:border-[#f2f2f2] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9a9a9a]">
                Description & Chapters
              </span>
              <textarea
                rows={4}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder={"00:00 Introduction\n02:15 Key Discussion\n14:40 Final Takeaways"}
                className="w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] p-3 text-[12.5px] text-[#f2f2f2] focus:border-[#f2f2f2] focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-1">
                <span className="text-[11px] font-medium text-[#9a9a9a]">Visibility</span>
                <select
                  value={visibility}
                  onChange={e => setVisibility(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] px-2.5 text-[12px] text-[#f2f2f2]"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[#9a9a9a]">Target Publish Time</span>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={e => setScheduleAt(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] px-3 font-mono text-[11.5px] text-[#f2f2f2]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9a9a9a]">Hashtags / Keywords</span>
              <input
                value={hashtags}
                onChange={e => setHashtags(e.target.value)}
                className="h-9 w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] px-3 font-mono text-[11.5px] text-[#f2f2f2] focus:border-[#f2f2f2] focus:outline-none"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
}
