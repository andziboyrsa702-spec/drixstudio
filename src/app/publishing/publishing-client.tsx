"use client";

import { useRef, useState } from "react";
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

const ZIP_CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

async function buildStoredZip(entries: Array<[string, Blob | string]>): Promise<Blob> {
  const out: BlobPart[] = [];
  const dir: BlobPart[] = [];
  let offset = 0;
  const enc = new TextEncoder();
  for (const [name, data] of entries) {
    const bytes = new Uint8Array(await new Blob([data]).arrayBuffer());
    const nameBytes = enc.encode(name);
    let crc = ~0;
    for (let i = 0; i < bytes.length; i++) {
      crc = ZIP_CRC_TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    }
    crc = ~crc >>> 0;
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x800, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, nameBytes.length, true);
    out.push(header.buffer, nameBytes, bytes);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, 0x800, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, bytes.length, true);
    central.setUint32(24, bytes.length, true);
    central.setUint16(28, nameBytes.length, true);
    central.setUint32(42, offset, true);
    dir.push(central.buffer, nameBytes);
    offset += 30 + nameBytes.length + bytes.length;
  }
  const dirLen = dir.reduce((sum, part) => sum + (part instanceof ArrayBuffer ? part.byteLength : (part as Uint8Array).byteLength), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, dirLen, true);
  end.setUint32(16, offset, true);
  return new Blob([...out, ...dir, end.buffer], { type: "application/zip" });
}

export function PublishingClient({
  exportsList
}: {
  exportsList: ReadyExportItem[];
}) {
  const [tab, setTab] = useState<Tab>("publish");
  const [selectedExportId, setSelectedExportId] = useState(exportsList[0]?.id ?? "");
  const [platform, setPlatform] = useState<PublishingPlatformId>("youtube");
  const [selectedPlatforms, setSelectedPlatforms] = useState<PublishingPlatformId[]>(["youtube"]);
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
  const [localMediaFile, setLocalMediaFile] = useState<{ name: string; url: string; sizeBytes: number } | null>(null);
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  const selectedExport = exportsList.find((e) => e.id === selectedExportId) ?? exportsList[0] ?? null;
  const youtubeConnection = connections.find((c) => c.platform === "youtube");
  const activePlatformMeta =
    PUBLISHING_PLATFORM_LIST.find((p) => p.id === platform) ?? PUBLISHING_PLATFORM_LIST[0];
  const activeConnection = connections.find((c) => c.platform === platform);
  const fullPreviewDesc = [description.trim(), platform === "youtube" ? chapters.trim() : "", hashtags.trim()]
    .filter(Boolean)
    .join("\n\n");
  const validation = validateReleaseMetadata({
    platform,
    title,
    description: [description, hashtags, chapters].filter(Boolean).join("\n\n"),
    sizeBytes: selectedExport?.sizeBytes,
    scheduledFor: scheduleAt || null
  });
  const tagMatches = hashtags.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const chapterStatus = (() => {
    const lines = chapters.trim().split("\n").filter((x) => x.trim());
    if (!lines.length) return "";
    const secs = lines.map((line) => {
      const m = line.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d\d)\s+\S/);
      return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : NaN;
    });
    if (secs.some(Number.isNaN)) return "Each chapter line needs a time then a name";
    if (secs[0] !== 0) return "First chapter must start at 00:00";
    if (platform === "youtube" && secs.length < 3) return "YouTube needs at least 3 chapters";
    for (let idx = 1; idx < secs.length; idx++) {
      if (secs[idx] - secs[idx - 1] < 10) return "Chapters must be 10s+ apart, in order";
    }
    return "ok";
  })();
  const maxTitleLen = activePlatformMeta.maxTitleChars;
  const maxDescLen = activePlatformMeta.maxDescriptionChars;
  const titleOver = maxTitleLen > 0 && title.length > maxTitleLen;
  const descOver = maxDescLen > 0 && fullPreviewDesc.length > maxDescLen;
  const withinLimits = !titleOver && !descOver && validation.valid;
  const readinessChecks: Array<[boolean, string]> = [
    [Boolean(selectedExport || localMediaFile), "Master export selected"],
    [selectedPlatforms.length > 0, "At least one platform"],
    [title.trim().length >= 10, "Title of 10 characters or more"],
    [description.trim().length >= 60, "Description of 60 characters or more"],
    [tagMatches.length >= 2, "Two or more hashtags"],
    [Boolean(thumbnailDataUrl), "Thumbnail attached"],
    [withinLimits, withinLimits ? "Within every platform limit" : `Too long for ${activePlatformMeta.name}`],
    [!chapterStatus || chapterStatus === "ok", chapterStatus && chapterStatus !== "ok" ? chapterStatus : "Chapters are valid"]
  ];
  const readinessPassed = readinessChecks.filter(([ok]) => ok).length;
  const readinessPct = Math.round((readinessPassed / readinessChecks.length) * 100);
  const ringCircumference = 2 * Math.PI * 32;
  const isTallPlatform = platform === "instagram" || platform === "tiktok";
  const formatTimecode = (sec: number) => {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h ? `${h}:${String(m).padStart(2, "0")}` : String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  const activePreviewVideoUrl = selectedExport?.downloadUrl || localMediaFile?.url || null;
  const platformOpenUrl = (() => {
    switch (platform) {
      case "youtube": return "https://studio.youtube.com";
      case "facebook": return "https://business.facebook.com";
      case "instagram": return "https://www.instagram.com";
      case "tiktok": return "https://www.tiktok.com/upload";
      case "twitch": return "https://dashboard.twitch.tv";
      case "linkedin": return "https://www.linkedin.com/feed";
      case "x": return "https://x.com/compose/post";
      default: return "https://studio.youtube.com";
    }
  })();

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
      const json = (await res.json().catch(() => ({}))) as {
        suggestion?: { title: string; description: string; hashtags: string; chapters: string };
      };
      if (json.suggestion) {
        setTitle(json.suggestion.title);
        setDescription(json.suggestion.description);
        setHashtags(json.suggestion.hashtags);
        if (json.suggestion.chapters) setChapters(json.suggestion.chapters);
        setPublishMessage("Prepared suggested release details. Review before publishing.");
        return;
      }
    } catch {
      // fall through to smart client-side fallback
    } finally {
      setPreparing(false);
    }
    const base = (title.trim() || selectedExport?.projectName || localMediaFile?.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ") || "New Release")
      .replace(/\b\p{Ll}/gu, (c) => c.toUpperCase());
    if (!title.trim()) setTitle(base.slice(0, 100));
    if (!description.trim()) setDescription(`${base}\n\nWatch the full video, share it with someone who needs it, and subscribe for the next release.`);
    const words = base.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
    setHashtags([...new Set([...tagMatches, ...words.slice(0, 3).map((w) => `#${w}`), "#production", "#release"])].slice(0, 8).join(" "));
    setPublishMessage("Filled release details from your title and file name. Edit before publishing.");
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
    <div className="mx-auto max-w-[1460px] space-y-4">
      {/* Liquid Glass Pill Tab Bar */}
      <div
        role="tablist"
        aria-label="Publishing sections"
        className="flex w-max max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.10] bg-gradient-to-br from-white/[0.09] via-white/[0.03] to-white/[0.02] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium transition-all cursor-pointer ${
                active
                  ? "bg-gradient-to-b from-[#ff5468] to-[#c4122f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-6px_#e0203a]"
                  : "text-[#b3aab6] hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
              {t.id === "schedule" && exportsList.length > 0 && (
                <span className="ml-0.5 rounded-full bg-white/[0.22] px-1.5 text-[10px] font-semibold">
                  {exportsList.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Keep SocialConnectPanel mounted silently so account status stays fresh */}
      <div className={tab === "accounts" ? "rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl" : "hidden"}>
        <SocialConnectPanel mode="publishing" returnTo="/publishing" onConnectionsChange={setConnections} />
      </div>

      {tab === "publish" && (
        <div className="grid items-start gap-4 xl:grid-cols-[280px_minmax(0,1fr)_330px]">
          {/* Column 1: Master Exports */}
          <section className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#fbf9fc]">Master exports</h2>
              <span className="rounded-[8px] bg-white/[0.10] px-2 py-0.5 text-[10px] font-bold text-white">
                {exportsList.length + (localMediaFile ? 1 : 0)}
              </span>
            </div>
            <input
              ref={(el) => { localFileInputRef.current = el; }}
              type="file"
              accept="video/*,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.type.startsWith("image/")) {
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") setThumbnailDataUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                  setPublishMessage(`Attached thumbnail: ${file.name}`);
                  e.target.value = "";
                  return;
                }
                const url = URL.createObjectURL(file);
                setLocalMediaFile({ name: file.name, url, sizeBytes: file.size });
                if (!title.trim()) setTitle(file.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " "));
                setPublishMessage(`Loaded local preview: ${file.name}`);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => localFileInputRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-[18px] border border-dashed border-white/[0.22] px-3 py-5 text-center transition hover:border-[#ff5468] hover:bg-[#ff5468]/[0.06] cursor-pointer"
            >
              <span className="grid h-12 w-12 place-items-center rounded-[16px] bg-gradient-to-br from-[#ff5468] to-[#9b0e26] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_12px_26px_-8px_#e0203a]">
                <Download className="h-5 w-5 rotate-180" />
              </span>
              <b className="text-[12px] text-[#fbf9fc]">Drop an MP4 export here</b>
              <span className="text-[10.5px] text-[#b3aab6]">or click to choose a local file</span>
            </button>
            {localMediaFile && (
              <div className="flex items-center gap-2.5 rounded-[14px] border border-[#ff5468]/60 bg-[#ff5468]/15 p-2 text-left text-white">
                <div className="flex h-[40px] w-[62px] shrink-0 items-center justify-center rounded-[10px] bg-black/50 text-[9px] font-mono text-[#ff98a4]">
                  LOCAL
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11.5px] font-medium">{localMediaFile.name}</div>
                  <div className="text-[10px] text-[#d4ccd6]">{formatBytes(localMediaFile.sizeBytes)}</div>
                </div>
              </div>
            )}
            {exportsList.length > 0 && (
              <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-0.5">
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
                      className={`flex w-full items-center gap-2.5 rounded-[14px] border p-2 text-left transition cursor-pointer ${
                        active
                          ? "border-[#ff5468]/60 bg-[#ff5468]/15 text-white"
                          : "border-transparent bg-white/[0.03] text-[#e4dce6] hover:bg-white/[0.07]"
                      }`}
                    >
                      <div className="flex h-[44px] w-[72px] shrink-0 items-center justify-center rounded-[10px] bg-black/50 text-[#b3aab6]">
                        <Send className="h-3.5 w-3.5 opacity-70" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12px] font-medium text-[#fbf9fc]">{exp.projectName}</div>
                        <div className="mt-0.5 truncate text-[10.5px] text-[#b3aab6]">
                          {formatBytes(exp.sizeBytes ?? 0)} · {formatRelativeDate(exp.createdAt)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Column 2: Release Composer */}
          <section className="space-y-3.5 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#fbf9fc]">Release composer</h2>
              <button
                type="button"
                disabled={preparing}
                onClick={() => void prepareReleaseCopy()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.07] px-3 text-[11.5px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:bg-white/[0.14] disabled:opacity-50 cursor-pointer"
              >
                {preparing ? "Preparing…" : "Suggest release details"}
              </button>
            </div>

            {/* 7 Platform Multi-Select Pill Selector */}
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {PUBLISHING_PLATFORM_LIST.map((p) => {
                const selected = selectedPlatforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedPlatforms((prev) => {
                        if (prev.includes(p.id)) {
                          const next = prev.filter((id) => id !== p.id);
                          if (platform === p.id && next.length > 0) setPlatform(next[0]);
                          return next.length > 0 ? next : prev;
                        }
                        setPlatform(p.id);
                        return [...prev, p.id];
                      });
                    }}
                    title={p.statusSummary}
                    className={`flex flex-col items-center justify-center rounded-[15px] border px-1 py-2.5 text-center transition cursor-pointer ${
                      selected
                        ? "border-[#ff5468]/70 bg-gradient-to-b from-[#ff5468]/40 to-[#c4122f]/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_22px_-12px_#e0203a]"
                        : "border-white/[0.10] bg-white/[0.04] text-[#d4ccd6] hover:bg-white/[0.09]"
                    }`}
                  >
                    <b className="text-[13.5px] font-bold tracking-tight">{p.shortLabel}</b>
                    <small className="mt-0.5 text-[9px] text-[#b3aab6]">
                      {p.directUploadStatus === "ready" ? "Direct" : p.directUploadStatus === "live_only" ? "Live" : "Package"}
                    </small>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1 text-[11px] text-[#b3aab6]">
              <div className="flex items-center justify-between">
                <span>Title</span>
                <span className={titleOver ? "font-semibold text-[#ff7b8a]" : "font-mono text-[10px]"}>
                  {maxTitleLen > 0 ? `${title.length} / ${maxTitleLen}` : title.length}
                </span>
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Name this release"
                className="h-9 w-full rounded-[12px] border border-white/[0.10] bg-black/35 px-3 text-[12.5px] text-white outline-none focus:border-[#ff5468]/60"
              />
            </label>

            <label className="block space-y-1 text-[11px] text-[#b3aab6]">
              <div className="flex items-center justify-between">
                <span>Description</span>
                <span className={descOver ? "font-semibold text-[#ff7b8a]" : "font-mono text-[10px]"}>
                  {maxDescLen > 0 ? `${fullPreviewDesc.length} / ${maxDescLen}` : fullPreviewDesc.length}
                </span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="What is it about, and why should someone watch?"
                className="w-full rounded-[14px] border border-white/[0.10] bg-black/35 p-3 text-[12.5px] text-white outline-none focus:border-[#ff5468]/60"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-[11px] text-[#b3aab6]">
                <div className="flex items-center justify-between gap-2">
                  <span>Chapters (optional)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const vid = previewVideoRef.current;
                      if (!vid) {
                        setPublishMessage("Select a video export to stamp chapters at the playhead.");
                        return;
                      }
                      const stamp = `${formatTimecode(vid.currentTime)} `;
                      setChapters((prev) => `${prev ? `${prev.trimEnd()}\n` : ""}${stamp}`);
                    }}
                    className="rounded-full border border-white/[0.14] bg-white/[0.06] px-2 py-0.5 text-[9.5px] font-medium text-[#fbf9fc] hover:bg-white/[0.14] cursor-pointer"
                  >
                    + at playhead
                  </button>
                </div>
                <textarea
                  value={chapters}
                  onChange={(e) => setChapters(e.target.value)}
                  rows={3}
                  placeholder="00:00 Intro"
                  className="w-full rounded-[14px] border border-white/[0.10] bg-black/35 p-2.5 font-mono text-[11.5px] text-white outline-none focus:border-[#ff5468]/60"
                />
              </label>
              <label className="block space-y-1 text-[11px] text-[#b3aab6]">
                <span>Tags / hashtags</span>
                <textarea
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  rows={3}
                  className="w-full rounded-[14px] border border-white/[0.10] bg-black/35 p-2.5 text-[12px] text-white outline-none focus:border-[#ff5468]/60"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-[11px] text-[#b3aab6]">
                <span>Visibility</span>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "unlisted" | "private" | "public")}
                  className="h-9 w-full rounded-[12px] border border-white/[0.10] bg-black/35 px-3 text-[12.5px] text-white outline-none [color-scheme:dark]"
                >
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </label>
              <label className="block space-y-1 text-[11px] text-[#b3aab6]">
                <span>Schedule publish (optional)</span>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  className="h-9 w-full rounded-[12px] border border-white/[0.10] bg-black/35 px-3 font-mono text-[11.5px] text-white outline-none [color-scheme:dark]"
                />
              </label>
            </div>

            {validation.warnings.map((w) => (
              <div key={w} className="rounded-[12px] border border-[#ffb340]/30 bg-[#ffb340]/10 px-3 py-2 text-[11px] text-[#ffd28a]">
                {w}
              </div>
            ))}
            {publishError && (
              <div role="alert" className="rounded-[12px] border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] px-3 py-2 text-[11.5px] text-[#ff8590]">
                {publishError}
              </div>
            )}
            {publishMessage && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#34d373]/40 bg-[#34d373]/10 px-3 py-2 text-[11.5px] text-[#9bf0b8]">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> {publishMessage}</span>
                {publishedUrl && (
                  <a href={publishedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline">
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
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#ff8090]/60 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-5 text-[12.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_28px_-4px_rgba(224,32,58,0.6)] hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {publishing
                  ? "Publishing…"
                  : scheduleAt
                    ? "Schedule Release"
                    : platform === "youtube" && youtubeConnection
                      ? "Publish to YouTube"
                      : "Save to release queue"}
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(buildMetadataKit());
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-4 text-[12px] font-medium text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy details"}
              </button>
              <button
                type="button"
                onClick={() => {
                  void (async () => {
                    const kitBody = selectedPlatforms
                      .map((pid) => {
                        const meta = PUBLISHING_PLATFORM_LIST.find((m) => m.id === pid);
                        return `=== ${(meta?.name ?? pid).toUpperCase()} ===\n${title ? `Title: ${title}\n\n` : ""}${fullPreviewDesc}`;
                      })
                      .join("\n\n") + `\n\nVisibility: ${visibility}\nScheduled: ${scheduleAt || "Immediate"}\n`;
                    const entries: Array<[string, Blob | string]> = [["release-details.txt", kitBody]];
                    if (thumbnailDataUrl) {
                      const thumbBlob = await fetch(thumbnailDataUrl).then((r) => r.blob());
                      entries.push(["thumbnail.png", thumbBlob]);
                    }
                    const zipBlob = await buildStoredZip(entries);
                    const url = URL.createObjectURL(zipBlob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${(title || "release").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-release-kit.zip`;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                    setPublishMessage("Downloaded release kit (.zip).");
                  })();
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-4 text-[12px] font-medium text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Release kit (.zip)
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(buildMetadataKit());
                  window.open(platformOpenUrl, "_blank", "noopener");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-4 text-[12px] font-medium text-[#fbf9fc] hover:bg-white/[0.12] cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Copy &amp; open
              </button>
            </div>
          </section>

          {/* Column 3: Live Platform Preview + Release Readiness Ring */}
          <aside className="space-y-4">
            <section className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[#fbf9fc]">Preview</h3>
                <select
                  aria-label="Preview platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as PublishingPlatformId)}
                  className="h-7 rounded-full border border-white/[0.12] bg-black/45 px-2.5 text-[11px] font-medium text-[#f5f0f6] outline-none [color-scheme:dark]"
                >
                  {PUBLISHING_PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="overflow-hidden rounded-[18px] border border-white/[0.12] bg-[#09060a]">
                <div
                  className={`relative grid place-items-center bg-black ${
                    isTallPlatform ? "aspect-[9/12]" : "aspect-video"
                  }`}
                >
                  {activePreviewVideoUrl ? (
                    <video
                      ref={(el) => { previewVideoRef.current = el; }}
                      src={activePreviewVideoUrl}
                      poster={thumbnailDataUrl ?? undefined}
                      controls
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : thumbnailDataUrl ? (
                    <img src={thumbnailDataUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[11px] text-[#b3aab6]">No media selected</span>
                  )}
                </div>
                <div className="p-3.5">
                  {maxTitleLen > 0 && (
                    <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-white">
                      {title || "Your title appears here"}
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ff5468] to-[#5c0a1c] text-[10px] font-bold text-white">
                      {activePlatformMeta.shortLabel}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] font-medium text-[#fbf9fc]">
                        {activeConnection?.accountName || "Your channel"}
                      </div>
                      <div className="text-[10px] capitalize text-[#b3aab6]">
                        {activePlatformMeta.name} · {visibility}
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-[11px] text-[#b3aab6]">
                    {fullPreviewDesc || "Your description appears here."}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
              <div className="flex items-center gap-3.5">
                <div className="relative h-[76px] w-[76px] shrink-0">
                  <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
                    <circle cx="38" cy="38" r="32" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="8" />
                    <circle
                      cx="38"
                      cy="38"
                      r="32"
                      fill="none"
                      stroke={readinessPct === 100 ? "#34d373" : readinessPct >= 60 ? "#ffb340" : "#ff5468"}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${(readinessPct / 100) * ringCircumference} ${ringCircumference}`}
                      transform="rotate(-90 38 38)"
                    />
                  </svg>
                  <b className="absolute inset-0 grid place-items-center text-[18px] font-bold text-white">
                    {readinessPct}%
                  </b>
                </div>
                <div>
                  <h3 className="text-[13.5px] font-semibold text-white">Release readiness</h3>
                  <p className="text-[11px] text-[#b3aab6]">
                    {readinessPassed} of {readinessChecks.length} checks passed
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {readinessChecks.map(([ok, label]) => (
                  <div key={label} className={`flex items-center gap-2 text-[11.5px] ${ok ? "text-[#fbf9fc]" : "text-[#b3aab6]"}`}>
                    <span
                      className={`grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full border ${
                        ok ? "border-[#34d373] bg-[#34d373] text-[#04210f]" : "border-white/25"
                      }`}
                    >
                      {ok && <CheckCircle2 className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}

      {tab === "schedule" && (
        <PublishingCalendarPanel
          onScheduleDate={(isoDateTimeLocal) => {
            setScheduleAt(isoDateTimeLocal);
            setTab("publish");
            setPublishMessage(`Schedule date set to ${isoDateTimeLocal.replace("T", " ")} — finish details and save to queue.`);
          }}
        />
      )}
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
