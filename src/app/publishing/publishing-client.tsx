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
      <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
              Social Distribution Channels
            </h2>
            <p className="text-[11.5px] text-[#7c8494]">
              Direct API publishing requires official OAuth credentials. Manual studio export
              packages are always available.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#2b313d] bg-[#16191f] px-2.5 py-1 font-mono text-[10px] text-[#9aa2b1]">
            <Info className="h-3 w-3 text-[#e0a130]" /> NO SIMULATED UPLOADS
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {platforms.map(p => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-[3px] border border-[#252a33] bg-[#14171c] p-3.5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#eceef2]">
                    <Globe className="h-3.5 w-3.5 text-[#e0a130]" />
                    {p.name}
                  </span>
                  <span
                    className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[9.5px] ${
                      p.configured
                        ? "border-[#255745] bg-[#12261f] text-[#4ad0a0]"
                        : "border-[#3c4454] bg-[#1a1e26] text-[#9aa2b1]"
                    }`}
                  >
                    {p.configured ? "OAUTH READY" : "MANUAL MODE"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[#8d96a5]">{p.formatNotes}</p>
                {!p.configured && (
                  <p className="mt-2 font-mono text-[9.5px] text-[#767f90]">
                    Requires env: {p.requiredEnv}
                  </p>
                )}
              </div>
              <a
                href={p.uploadUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex h-7 items-center justify-center gap-1.5 rounded-[2px] border border-[#2c323e] bg-[#181b21] text-[11px] text-[#dce0e8] hover:border-[#e0a130]"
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
        <section className="rounded-[4px] border border-[#222730] bg-[#111317]">
          <div className="border-b border-[#222730] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
              Validated Master Exports ({exportsList.length})
            </h2>
            <p className="text-[11px] text-[#7c8494]">
              Only completed FFmpeg renders stored in private export storage appear here
            </p>
          </div>
          {exportsList.length > 0 ? (
            <div className="divide-y divide-[#1d2129]">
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
                      active ? "bg-[#1a1d24]" : "hover:bg-[#15181e]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ad0a0]" />
                        <span className="truncate text-[13px] font-medium text-[#eceef2]">
                          {exp.projectName}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-[#767f90]">
                        MP4 · {formatBytes(exp.sizeBytes)} · {formatRelativeDate(exp.createdAt)}
                      </div>
                    </div>
                    {exp.downloadUrl && (
                      <a
                        href={exp.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#181b21] px-2.5 text-[11px] text-[#eceef2] hover:border-[#e0a130]"
                      >
                        <Download className="h-3 w-3" /> MP4
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-12 text-center text-[12px] text-[#7c8494]">
              No rendered MP4 exports yet. Open a project in the Video Editor and run{" "}
              <strong>Export MP4</strong> to generate a validated master file.
            </div>
          )}
        </section>

        {/* Right: Metadata & Release Package Composer */}
        <section className="rounded-[4px] border border-[#222730] bg-[#111317] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#222730] pb-3">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-[#e0a130]" />
              <h2 className="text-[13.5px] font-semibold text-[#eceef2]">
                Release Metadata & Delivery Kit
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyKit()}
                className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-[#2c323e] bg-[#16191e] px-2.5 text-[11px] text-[#dce0e8] hover:border-[#e0a130] cursor-pointer"
              >
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy Kit"}
              </button>
              <button
                type="button"
                onClick={downloadMetadataKit}
                className="inline-flex h-7 items-center gap-1 rounded-[2px] bg-[#e0a130] px-3 text-[11px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] cursor-pointer"
              >
                <FileText className="h-3 w-3" /> Export .TXT Kit
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9aa2b1]">Release Title</span>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Episode or campaign title"
                className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[12.5px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9aa2b1]">
                Description & Chapters
              </span>
              <textarea
                rows={4}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder={"00:00 Introduction\n02:15 Key Discussion\n14:40 Final Takeaways"}
                className="w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] p-3 text-[12.5px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-1">
                <span className="text-[11px] font-medium text-[#9aa2b1]">Visibility</span>
                <select
                  value={visibility}
                  onChange={e => setVisibility(e.target.value)}
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-2.5 text-[12px] text-[#eceef2]"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[#9aa2b1]">Target Publish Time</span>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={e => setScheduleAt(e.target.value)}
                  className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 font-mono text-[11.5px] text-[#eceef2]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9aa2b1]">Hashtags / Keywords</span>
              <input
                value={hashtags}
                onChange={e => setHashtags(e.target.value)}
                className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 font-mono text-[11.5px] text-[#eceef2] focus:border-[#e0a130] focus:outline-none"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
}
