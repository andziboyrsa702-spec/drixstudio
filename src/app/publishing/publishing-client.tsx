"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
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
  planAllowed: boolean;
  requiredEnv: string;
  uploadUrl: string;
  formatNotes: string;
};
type ConnectedAccount = { platform: string; accountId: string; accountName: string; expiresAt: string | null };

export function PublishingClient({
  exportsList,
  platforms
}: {
  exportsList: ReadyExportItem[];
  platforms: PlatformStatus[];
}) {
  const thumbVideoRef = useRef<HTMLVideoElement>(null);
  const [selectedExportId, setSelectedExportId] = useState(exportsList[0]?.id ?? "");
  const [title, setTitle] = useState(exportsList[0]?.projectName ?? "");
  const [description, setDescription] = useState("");
  const [hashtags, setHashtags] = useState("#drixstudio #production #video");
  const [visibility, setVisibility] = useState("unlisted");
  const [scheduleAt, setScheduleAt] = useState("");
  const [copied, setCopied] = useState(false);
  const [capturedThumbUrl, setCapturedThumbUrl] = useState<string | null>(null);
  const [connections, setConnections] = useState<ConnectedAccount[]>([]);
  const [connectionLoadError, setConnectionLoadError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishedUrl, setPublishedUrl] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/publishing/connections", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Connected account status is unavailable.");
        return response.json() as Promise<{ connections?: ConnectedAccount[] }>;
      })
      .then(data => { if (active) setConnections(data.connections ?? []); })
      .catch(() => { if (active) setConnectionLoadError("Could not refresh connected account status."); });
    return () => { active = false; };
  }, []);

  const selectedExport =
    exportsList.find(e => e.id === selectedExportId) ?? exportsList[0] ?? null;

  async function publishToYouTube() {
    if (!selectedExport || !platforms.find(platform => platform.id === "youtube")?.planAllowed || !connections.some(connection => connection.platform === "youtube")) return;
    setPublishing(true);
    setPublishError("");
    setPublishedUrl("");
    try {
      const response = await fetch("/api/publishing/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exportId: selectedExport.id,
          title: title.trim(),
          description: [description.trim(), hashtags.trim()].filter(Boolean).join("\n\n"),
          visibility
        })
      });
      const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "YouTube publishing failed.");
      setPublishedUrl(result.url);
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "YouTube publishing failed.");
    } finally {
      setPublishing(false);
    }
  }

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

  function captureThumbnailFrame() {
    const v = thumbVideoRef.current;
    if (!v || v.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth || 1280;
    canvas.height = v.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      setCapturedThumbUrl(dataUrl);
    } catch {
      // Cross-origin fallback
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Platform API Connection Matrix */}
      <section className="studio-panel rounded-md border border-[#2c3442] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-medium text-white">Distribution channels</h2>
            <p className="text-[11.5px] text-[#7a7a7a]">
              Connect official OAuth integrations when configured, or use direct export packages.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded border border-[#374053] bg-[#222834] px-2.5 py-1 text-[11px] text-[#9a9a9a]">
            <Info className="h-3 w-3 text-[#a1a1a1]" /> Official API or manual export
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {platforms.map(p => {
            const connected = connections.find(item => item.platform === p.id);
            return (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-md border border-[#2c3442] bg-[#202530] p-3.5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-medium text-white">
                    <Globe className="h-3.5 w-3.5 text-[#a1a1a1]" />
                    {p.name}
                  </span>
                  <span className="rounded border border-[#333333] bg-[#272e3c] px-1.5 py-0.5 font-mono text-[9.5px] text-[#cccccc]">
                    {connected ? "CONNECTED" : !p.planAllowed ? "UPGRADE REQUIRED" : p.configured ? "OAUTH CONFIGURED" : "MANUAL"}
                  </span>
                </div>
                <p className="mt-2 text-[11.5px] text-[#8a8a8a]">{p.formatNotes}</p>
                {connected && <p className="mt-2 text-[10px] text-emerald-300">Connected as {connected.accountName}</p>}
                {!p.planAllowed && p.id === "youtube" && <a href="/billing" className="mt-2 inline-flex text-[10px] text-[#c7d2fe] underline">Upgrade to Creator for direct publishing</a>}
                {!connected && !p.configured && p.planAllowed && (
                  <p className="mt-2 font-mono text-[10px] text-[#707070]">
                    Env: {p.requiredEnv}
                  </p>
                )}
              </div>
              <div className="mt-3 flex gap-1.5">
                {p.configured && (
                  <a
                    href={`/api/publishing/oauth?platform=${p.id}`}
                    className="inline-flex h-7 flex-1 items-center justify-center rounded bg-[#b83b44] text-[11px] font-medium text-white hover:bg-[#ca4a53]"
                  >
                    {connected ? "Reconnect YouTube" : "Connect YouTube"}
                  </a>
                )}
                <a
                  href={p.uploadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-[#374053] bg-[#252b38] text-[11px] text-[#dedede] hover:border-[#4a4a4a]"
                >
                  Studio <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            );
          })}
        </div>
        {connectionLoadError && <p className="mt-2 text-[10px] text-amber-300">{connectionLoadError}</p>}
      </section>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Validated Exports + Thumbnail Frame Capture */}
        <div className="space-y-5">
          <section className="studio-panel rounded-md border border-[#2c3442]">
            <div className="border-b border-[#272e3b] px-4 py-3">
              <h2 className="text-[13.5px] font-medium text-white">
                Validated master exports ({exportsList.length})
              </h2>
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
                        setCapturedThumbUrl(null);
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 ${
                        active ? "bg-[#1f1f1f]" : "hover:bg-[#212732]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ec98c]" />
                          <span className="truncate text-[13px] font-medium text-white">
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
                          className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#374053] bg-[#252b38] px-2.5 text-[11px] text-white hover:border-[#4a4a4a]"
                        >
                          <Download className="h-3 w-3" /> MP4
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-6 py-10 text-center text-[12.5px] text-[#7a7a7a]">
                No rendered MP4 exports yet. Export a sequence from the Video Editor first.
              </div>
            )}
          </section>

          {selectedExport?.downloadUrl && (
            <section className="studio-panel rounded-md border border-[#2c3442] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-white">Thumbnail frame selector</span>
                <button
                  type="button"
                  onClick={captureThumbnailFrame}
                  className="inline-flex h-7 items-center gap-1.5 rounded bg-[#b83b44] px-2.5 text-[11.5px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" /> Capture frame
                </button>
              </div>
              <video
                ref={thumbVideoRef}
                src={selectedExport.downloadUrl}
                crossOrigin="anonymous"
                controls
                className="aspect-video w-full rounded-md border border-[#2c3442] bg-black"
              />
              {capturedThumbUrl && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-[#2f3747] bg-[#202530] p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={capturedThumbUrl}
                    alt="Captured thumbnail"
                    className="h-14 w-24 rounded object-cover border border-[#374053]"
                  />
                  <a
                    href={capturedThumbUrl}
                    download={`${(title || "thumbnail").replace(/[^a-zA-Z0-9_-]+/g, "_")}_thumb.png`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#333333] bg-[#1f1f1f] px-3 text-[12px] font-medium text-white hover:border-[#555555]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PNG
                  </a>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right: Metadata & Release Package Composer */}
        <section className="studio-panel rounded-md border border-[#2c3442] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#272e3b] pb-3">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-[#a1a1a1]" />
              <h2 className="text-[13.5px] font-medium text-white">Release metadata kit</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyKit()}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#374053] bg-[#222834] px-2.5 text-[11px] text-[#dedede] hover:border-[#4a4a4a] cursor-pointer"
              >
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={downloadMetadataKit}
                className="inline-flex h-7 items-center gap-1 rounded bg-[#b83b44] px-3 text-[11px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
              >
                <FileText className="h-3 w-3" /> Export .TXT
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-[11.5px] text-[#9a9a9a]">Release title</span>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Episode or campaign title"
                className="h-9 w-full rounded-md border border-[#374053] bg-[#11141a] px-3 text-[12.5px] text-white focus:border-[#555555] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11.5px] text-[#9a9a9a]">Description & chapters</span>
              <textarea
                rows={5}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder={"00:00 Introduction\n02:15 Main Discussion\n14:40 Final Takeaways"}
                className="w-full rounded-md border border-[#374053] bg-[#11141a] p-3 text-[12.5px] text-white focus:border-[#555555] focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-1">
                <span className="text-[11.5px] text-[#9a9a9a]">Visibility</span>
                <select
                  value={visibility}
                  onChange={e => setVisibility(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#374053] bg-[#11141a] px-2.5 text-[12px] text-white"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11.5px] text-[#9a9a9a]">Target schedule</span>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={e => setScheduleAt(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#374053] bg-[#11141a] px-3 font-mono text-[11.5px] text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11.5px] text-[#9a9a9a]">Hashtags / keywords</span>
              <input
                value={hashtags}
                onChange={e => setHashtags(e.target.value)}
                className="h-9 w-full rounded-md border border-[#374053] bg-[#11141a] px-3 font-mono text-[11.5px] text-white focus:border-[#555555] focus:outline-none"
              />
            </label>
          </div>

          <div className="border-t border-[#272e3b] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-white">Direct YouTube publishing</p>
                <p className="mt-1 text-[10px] text-[#818b9a]">
                  {connections.some(connection => connection.platform === "youtube") && platforms.find(platform => platform.id === "youtube")?.planAllowed
                    ? "Upload the selected completed MP4 using the connected channel."
                    : "Connect a YouTube channel above to enable direct publishing."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void publishToYouTube()}
                disabled={publishing || !selectedExport || !platforms.find(platform => platform.id === "youtube")?.planAllowed || !connections.some(connection => connection.platform === "youtube")}
                className="inline-flex h-9 items-center justify-center rounded bg-[#b83b44] px-4 text-[11.5px] font-semibold text-white hover:bg-[#ca4a53] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {publishing ? "Uploading to YouTube…" : "Publish to YouTube"}
              </button>
            </div>
            {publishError && <p role="alert" className="mt-3 text-[11px] text-rose-300">{publishError}</p>}
            {publishedUrl && <a href={publishedUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-[11px] text-emerald-300 underline">Open published YouTube video</a>}
          </div>
        </section>
      </div>
    </div>
  );
}
