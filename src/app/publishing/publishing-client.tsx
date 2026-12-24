"use client";

import { useState } from "react";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Package,
  Send
} from "lucide-react";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";
import {
  PUBLISHING_PLATFORM_LIST,
  validateReleaseMetadata,
  type PublishingPlatformId
} from "@/lib/publishing-engine";
import {
  SocialConnectPanel,
  type ConnectedSocialAccount
} from "@/components/social-connect-panel";
import { ThumbnailStudio } from "@/components/publishing/thumbnail-studio";
import { PublishingCalendarPanel } from "@/components/publishing/publishing-calendar";
import { DeliveryCentrePanel } from "@/components/publishing/delivery-centre-panel";
import { PublishingAnalyticsPanel } from "@/components/publishing/publishing-analytics-panel";

export type ReadyExportItem = {
  id: string;
  projectId: string;
  projectName: string;
  sizeBytes: number | null;
  createdAt: string;
  downloadUrl: string | null;
};

type Tab = "publish" | "schedule" | "thumbnails" | "delivery" | "analytics" | "accounts";

const TABS: Array<{ id: Tab; label: string; icon: typeof Send }> = [
  { id: "publish", label: "Publish", icon: Send },
  { id: "schedule", label: "Schedule & Jobs", icon: Calendar },
  { id: "thumbnails", label: "Thumbnail Studio", icon: ImageIcon },
  { id: "delivery", label: "Delivery Centre", icon: Package },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "accounts", label: "Accounts", icon: Link2 }
];

export function PublishingClient({
  exportsList
}: {
  exportsList: ReadyExportItem[];
}) {
  const [tab, setTab] = useState<Tab>("publish");
  const [selectedExportId, setSelectedExportId] = useState(exportsList[0]?.id ?? "");
  const [platform, setPlatform] = useState<PublishingPlatformId>("youtube");
  const [title, setTitle] = useState(exportsList[0]?.projectName ?? "");
  const [description, setDescription] = useState("");
  const [hashtags, setHashtags] = useState("#production #release");
  const [chapters, setChapters] = useState("");
  const [visibility, setVisibility] = useState<"unlisted" | "private" | "public">("unlisted");
  const [scheduleAt, setScheduleAt] = useState("");
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [connections, setConnections] = useState<ConnectedSocialAccount[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishMessage, setPublishMessage] = useState("");
  const [publishedUrl, setPublishedUrl] = useState("");

  const selectedExport = exportsList.find((e) => e.id === selectedExportId) ?? exportsList[0] ?? null;
  const youtubeConnection = connections.find((c) => c.platform === "youtube");
  const validation = validateReleaseMetadata({
    platform,
    title,
    description: [description, hashtags, chapters].filter(Boolean).join("\n\n"),
    sizeBytes: selectedExport?.sizeBytes,
    scheduledFor: scheduleAt || null
  });

  async function prepareReleaseCopy() {
    setPreparing(true);
    setPublishError("");
    try {
      const res = await fetch("/api/publishing/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: title || selectedExport?.projectName || "Production",
          summary: description,
          platform
        })
      });
      const json = (await res.json()) as {
        suggestion?: { title: string; description: string; hashtags: string; chapters: string };
      };
      if (json.suggestion) {
        setTitle(json.suggestion.title);
        setDescription(json.suggestion.description);
        setHashtags(json.suggestion.hashtags);
        if (json.suggestion.chapters) setChapters(json.suggestion.chapters);
        setPublishMessage("Prepared suggested release details. Review before publishing.");
      }
    } finally {
      setPreparing(false);
    }
  }

  async function submitRelease() {
    if (!selectedExport) return;
    setPublishing(true);
    setPublishError("");
    setPublishMessage("");
    setPublishedUrl("");

    try {
      const fullDesc = [description.trim(), chapters.trim(), hashtags.trim()].filter(Boolean).join("\n\n");

      if (platform === "youtube" && youtubeConnection && !scheduleAt) {
        const res = await fetch("/api/publishing/youtube", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exportId: selectedExport.id,
            title: title.trim(),
            description: fullDesc,
            visibility,
            tags: hashtags.split(/\s+/).map((t) => t.replace(/^#/, "")).filter(Boolean),
            thumbnailDataUrl,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
          })
        });
        const result = (await res.json().catch(() => ({}))) as { url?: string; error?: string; duplicatePrevented?: boolean; thumbnailUploaded?: boolean };
        if (!res.ok || !result.url) throw new Error(result.error || "YouTube publishing failed.");
        setPublishedUrl(result.url);
        setPublishMessage(
          result.duplicatePrevented
            ? "Already published — duplicate upload prevented."
            : result.thumbnailUploaded
              ? "Published video and thumbnail to YouTube."
              : "Published video to YouTube."
        );
      } else {
        const res = await fetch("/api/publishing/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exportId: selectedExport.id,
            projectId: selectedExport.projectId,
            platform,
            title: title.trim(),
            description: fullDesc,
            hashtags,
            chapters,
            visibility,
            scheduledFor: scheduleAt ? new Date(scheduleAt).toISOString() : null,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
          })
        });
        const result = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(result.error || "Could not queue release job.");
        setPublishMessage(scheduleAt ? "Release scheduled on the server queue." : "Saved release job to queue.");
      }
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Publishing failed.");
    } finally {
      setPublishing(false);
    }
  }

  function buildMetadataKit() {
    return [
      `DESTINATION: ${platform.toUpperCase()}`,
      `TITLE: ${title || selectedExport?.projectName || "Untitled Production"}`,
      `VISIBILITY: ${visibility.toUpperCase()}`,
      scheduleAt ? `SCHEDULE: ${scheduleAt}` : "SCHEDULE: Immediate",
      "",
      "DESCRIPTION:",
      description || "(Add summary)",
      chapters ? `\nCHAPTERS:\n${chapters}` : "",
      `\nTAGS: ${hashtags}`
    ].filter(Boolean).join("\n");
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* Unified Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-[#f5f5f7]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
              {active && <span className="h-1.5 w-1.5 rounded-full bg-[#d11a2a]" />}
            </button>
          );
        })}
      </div>

      {/* Keep SocialConnectPanel mounted silently so account status stays fresh */}
      <div className={tab === "accounts" ? "rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4" : "hidden"}>
        <SocialConnectPanel mode="publishing" returnTo="/publishing" onConnectionsChange={setConnections} />
      </div>

      {tab === "publish" && (
        <div className="grid items-start gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          {/* Exports */}
          <section className="rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)]">
            <div className="border-b border-white/[0.09] px-4 py-3 text-xs font-semibold text-[#f5f5f7]">
              Master Exports ({exportsList.length})
            </div>
            {exportsList.length > 0 ? (
              <div className="divide-y divide-white/[0.08]">
                {exportsList.map((exp) => {
                  const active = selectedExport?.id === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        setSelectedExportId(exp.id);
                        setTitle(exp.projectName);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer ${
                        active ? "bg-[rgba(18,18,24,0.58)]" : "hover:bg-[rgba(8,8,12,0.68)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-[#f5f5f7]">{exp.projectName}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#71717a]">
                          {formatBytes(exp.sizeBytes ?? 0)} · {formatRelativeDate(exp.createdAt)}
                        </div>
                      </div>
                      {active && <span className="h-2 w-2 shrink-0 rounded-full bg-[#d11a2a]" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#71717a]">Render an MP4 export first to publish or deliver.</div>
            )}
          </section>

          {/* Release Composer */}
          <section className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#f5f5f7]">Release Composer</h2>
              <button
                type="button"
                disabled={preparing}
                onClick={() => void prepareReleaseCopy()}
                className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10.5px] text-[#f5f5f7] hover:border-white/[0.13] disabled:opacity-50 cursor-pointer"
              >
                {preparing ? "Preparing your publication…" : "Suggest release details"}
              </button>
            </div>

            {/* Honest Destination Picker */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
              {PUBLISHING_PLATFORM_LIST.map((p) => {
                const selected = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className={`rounded border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                      selected ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                    }`}
                    title={p.statusSummary}
                  >
                    <div className="font-mono text-[10px] font-bold">{p.shortLabel}</div>
                    <div className="mt-0.5 text-[8.5px] text-[#71717a]">
                      {p.directUploadStatus === "ready" ? "Direct" : p.directUploadStatus === "live_only" ? "Live" : "Package"}
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="block text-[10px] text-[#a1a1aa]">
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-xs text-white outline-none" />
            </label>
            <label className="block text-[10px] text-[#a1a1aa]">
              Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-20 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5 text-xs text-white outline-none" />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-[10px] text-[#a1a1aa]">
                Chapters (optional)
                <textarea value={chapters} onChange={(e) => setChapters(e.target.value)} placeholder="00:00 Intro" className="mt-1 min-h-14 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 font-mono text-[11px] text-white outline-none" />
              </label>
              <label className="block text-[10px] text-[#a1a1aa]">
                Tags / Hashtags
                <textarea value={hashtags} onChange={(e) => setHashtags(e.target.value)} className="mt-1 min-h-14 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-white outline-none" />
              </label>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-[10px] text-[#a1a1aa]">
                Visibility
                <select value={visibility} onChange={(e) => setVisibility(e.target.value as "unlisted" | "private" | "public")} className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-white outline-none [color-scheme:dark]">
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </label>
              <label className="block text-[10px] text-[#a1a1aa]">
                Schedule publish (optional)
                <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[11px] text-white outline-none [color-scheme:dark]" />
              </label>
            </div>

            {validation.warnings.map((w) => (
              <div key={w} className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-1.5 text-[10.5px] text-[#a1a1aa]">{w}</div>
            ))}
            {publishError && (
              <div role="alert" className="rounded border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] px-3 py-2 text-[11px] text-[#ff453a]">{publishError}</div>
            )}
            {publishMessage && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/20 bg-[rgba(18,18,24,0.58)] px-3 py-2 text-[11px] text-[#f5f5f7]">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> {publishMessage}</span>
                {publishedUrl && (
                  <a href={publishedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                    Open Release <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={publishing || !selectedExport || !validation.valid}
                onClick={() => void submitRelease()}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-4 text-xs font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {publishing
                  ? "Preparing your publication…"
                  : scheduleAt
                    ? "Schedule Release"
                    : platform === "youtube" && youtubeConnection
                      ? "Publish to YouTube"
                      : "Save to Release Queue"}
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(buildMetadataKit());
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-xs text-[#f5f5f7] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy Details"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([buildMetadataKit()], { type: "text/plain;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${(title || "release").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-release-kit.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 text-xs text-[#f5f5f7] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Release Kit
              </button>
            </div>
          </section>
        </div>
      )}

      {tab === "schedule" && <PublishingCalendarPanel />}
      {tab === "thumbnails" && (
        <ThumbnailStudio
          videoUrl={selectedExport?.downloadUrl ?? null}
          defaultHeadline={title || selectedExport?.projectName || "RELEASE"}
          activeThumbnail={thumbnailDataUrl}
          onSelectThumbnail={setThumbnailDataUrl}
        />
      )}
      {tab === "delivery" && <DeliveryCentrePanel exportsList={exportsList} />}
      {tab === "analytics" && <PublishingAnalyticsPanel />}
    </div>
  );
}
