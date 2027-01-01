"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Layers,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  breakCaptionLines,
  defaultFramingProfiles,
  detectCaptionCollisions,
  evaluateEditorialMoment,
  interpolateFaceTrack,
  PLATFORM_SAFE_ZONES,
  type AspectRatioId,
  type FaceTrackKeyframe,
  type SocialPlatformTarget,
} from "@/lib/shorts-editorial-engine";
import type {ShortsProductionConfig} from "@/lib/shorts-production";
import type { TranscriptSegment } from "@/lib/shorts-engine";

type ProTab = "editorial" | "captions" | "framing" | "batch";

type SeriesPresetRow = {
  id: string;
  name: string;
  description: string;
  aspect_ratio: AspectRatioId;
  is_shared: boolean;
  config: Record<string, unknown>;
};

type BatchRow = {
  id: string;
  name: string;
  status: string;
  clip_ids: string[];
  jobs: Array<{ id: string; clipId?:string; status: string; progress: number; errorMessage: string | null; ready: boolean }>;
  created_at: string;
};

export type WorkbenchCandidate = {
  id: string;
  title: string;
  hook: string;
  start: number;
  end: number;
  status: "pending" | "approved" | "rejected";
  captions: TranscriptSegment[];
  panX: number;
  zoom: number;
  colorPreset: string;
  production?:ShortsProductionConfig;
};

export function ShortsProWorkbench({
  projectId,
  candidates,
  activeCandidate,
  aspect,
  onApplySeriesPreset,
  onUpdateActiveFraming,onUpdateTrack,onBeforeQueue,
}: {
  projectId: string;
  candidates: WorkbenchCandidate[];
  activeCandidate: WorkbenchCandidate | null;
  aspect: AspectRatioId;
  onApplySeriesPreset?: (preset: { aspect: AspectRatioId; colorPreset?: string }) => void;
  onBeforeQueue?:()=>Promise<void>;
  onUpdateTrack?:(frames:FaceTrackKeyframe[])=>void;
  onUpdateActiveFraming?: (patch: { panX: number; zoom: number }) => void;
}) {
  const [tab, setTab] = useState<ProTab>("editorial");
  const [safePlatform, setSafePlatform] = useState<SocialPlatformTarget>("tiktok");
  const [maxChars, setMaxChars] = useState(26);

  // Continuous face-track keyframes (local working preview + manual keyframe append)
  const keyframes=useMemo(()=>activeCandidate?.production?.keyframes??[],[activeCandidate?.production?.keyframes]);
  function setKeyframes(update:(prev:FaceTrackKeyframe[])=>FaceTrackKeyframe[]){onUpdateTrack?.(update(keyframes));}
  const [scrubTime, setScrubTime] = useState(0);
  const [profiles, setProfiles] = useState(() => defaultFramingProfiles());

  // Persistent series presets & batch queue
  const [seriesPresets, setSeriesPresets] = useState<SeriesPresetRow[]>([]);
  const [seriesName, setSeriesName] = useState("");
  const [seriesShared, setSeriesShared] = useState(true);
  const [seriesMigrationPending, setSeriesMigrationPending] = useState(false);

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [batchName, setBatchName] = useState("");
  const [selectedBatchClipIds, setSelectedBatchClipIds] = useState<string[]>([]);
  const [batchMigrationPending, setBatchMigrationPending] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const editorial = useMemo(
    () => evaluateEditorialMoment(activeCandidate?.captions ?? []),
    [activeCandidate]
  );

  const collisions = useMemo(
    () => detectCaptionCollisions(activeCandidate?.captions ?? []),
    [activeCandidate]
  );

  const interpolated = useMemo(
    () => interpolateFaceTrack(keyframes, scrubTime),
    [keyframes, scrubTime]
  );

  const approvedCandidates = useMemo(
    () => candidates.filter(c => c.status === "approved"),
    [candidates]
  );

  const loadSeriesAndBatches = useCallback(async () => {
    if (!projectId) return;
    try {
      const [sRes, bRes] = await Promise.all([
        fetch(`/api/shorts/series?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
        fetch(`/api/shorts/batch?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" }),
      ]);
      const sData = await sRes.json();
      const bData = await bRes.json();
      if (sRes.ok) {
        setSeriesPresets(Array.isArray(sData.presets) ? sData.presets : []);
        setSeriesMigrationPending(Boolean(sData.migrationPending));
      }
      if (bRes.ok) {
        setBatches(Array.isArray(bData.batches) ? bData.batches : []);
        setBatchMigrationPending(Boolean(bData.migrationPending));
      }
    } catch {
      // ignore transient errors
    }
  }, [projectId]);

  useEffect(() => {
    if(tab!=="batch")return;void loadSeriesAndBatches();const timer=setInterval(()=>void loadSeriesAndBatches(),2500);return ()=>clearInterval(timer);
  }, [tab, loadSeriesAndBatches]);

  async function saveSeriesPreset() {
    if (!seriesName.trim()) return;
    setBusy(true); setStatusMsg("");
    try {
      const res = await fetch("/api/shorts/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projectId || null,
          name: seriesName.trim(),
          aspectRatio: aspect,
          isShared: seriesShared,
          config: {
            colorPreset: activeCandidate?.colorPreset || "Rec.709 Neutral",
            maxCharsPerLine: maxChars,
            safePlatform,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save series preset.");
      setSeriesPresets(prev => [data.preset, ...prev]);
      setSeriesName("");
      setStatusMsg("Series identity saved to your workspace.");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not save preset.");
    } finally { setBusy(false); }
  }

  async function deleteSeriesPreset(id: string) {
    const res = await fetch(`/api/shorts/series?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setSeriesPresets(prev => prev.filter(p => p.id !== id));
  }

  async function queueBatch() {
    if (!projectId || selectedBatchClipIds.length === 0) return;
    setBusy(true); setStatusMsg("Queuing approved clips for durable rendering…");
    try {
      await onBeforeQueue?.();
      const res = await fetch("/api/shorts/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: batchName.trim() || `Batch ${new Date().toLocaleDateString()}`,
          clipIds: selectedBatchClipIds,
          sharedStyle: {
            aspectRatio: aspect,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not queue batch.");
      setBatchName("");
      setSelectedBatchClipIds([]);
      setStatusMsg(`Queued ${data.queuedJobs ?? 0} render job(s).${data.failures?.length?" "+data.failures.length+" clip(s) failed validation or quota.":""}`);
      void loadSeriesAndBatches();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Batch queue failed.");
    } finally { setBusy(false); }
  }

  async function jobAction(job:BatchRow["jobs"][number],action:"cancel"|"download"|"retry"){
    setBusy(true);try{
      if(action==="retry"){if(!job.clipId)throw Error("Original candidate link unavailable.");await onBeforeQueue?.();const res=await fetch("/api/shorts/batch",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectId,clipIds:[job.clipId],name:"Retry "+job.clipId.slice(0,8)})});const data=await res.json();if(!res.ok||!data.queuedJobs)throw Error(data.error||"Retry failed");setStatusMsg("Retry queued.");}
      else{const res=await fetch("/api/shorts/render?jobId="+encodeURIComponent(job.id),{method:action==="cancel"?"DELETE":"GET",cache:"no-store"});const data=await res.json();if(!res.ok)throw Error(data.error||"Job action failed");if(action==="download"&&data.job?.downloadUrl){const a=document.createElement("a");a.href=data.job.downloadUrl;a.download="";a.target="_blank";a.rel="noopener";a.click();}else if(action==="cancel")setStatusMsg(data.warning||"Queued job cancelled.");}
      await loadSeriesAndBatches();
    }catch(e){setStatusMsg(String(e));}finally{setBusy(false);}
  }
  const duration = activeCandidate ? Math.max(2, activeCandidate.end - activeCandidate.start) : 30;
  const safeZone = PLATFORM_SAFE_ZONES[safePlatform];

  return (
    <section className="shorts-glass mt-4 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
        <div>
          <h3 className="text-[13px] font-semibold text-[#f5f5f7]">Production Workbench</h3>
          <p className="text-[11px] text-[#71717a]">Editorial analysis, caption checks, keyframed framing, series identities and durable batch queue.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-0.5 text-[11px]">
          {([
            ["editorial", "Editorial Score"],
            ["captions", "Caption Studio"],
            ["framing", "Keyframes & Profiles"],
            ["batch", "Series & Batch Queue"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded px-2.5 py-1 font-medium cursor-pointer ${tab === id ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#71717a] hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-1.5 text-[11.5px] text-[#f5f5f7]">{statusMsg}</div>
      )}

      {/* EDITORIAL */}
      {tab === "editorial" && (
        activeCandidate ? (
          <div className="grid gap-3 md:grid-cols-[260px_1fr]">
            <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#71717a]">Editorial Value</span>
                <span className="font-mono text-[22px] font-semibold text-white">{editorial.score}<span className="text-[11px] text-[#71717a]">/100</span></span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5"><span className="block text-[9.5px] text-[#71717a]">Opening</span><span className="font-mono text-white">{editorial.openingStrength}%</span></div>
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5"><span className="block text-[9.5px] text-[#71717a]">Closing</span><span className="font-mono text-white">{editorial.closingCompleteness}%</span></div>
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5"><span className="block text-[9.5px] text-[#71717a]">Q&amp;A Pair</span><span className="font-mono text-white">{editorial.qaExchangeDetected ? "Yes" : "No"}</span></div>
                <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5"><span className="block text-[9.5px] text-[#71717a]">Speaker Turns</span><span className="font-mono text-white">{editorial.speakerTurns}</span></div>
              </div>
              <p className="text-[10px] text-[#71717a]">Editorial heuristics support selection and pacing — they do not guarantee reach or performance.</p>
            </div>
            <div className="space-y-1.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#71717a]">Why this moment was evaluated</div>
              {editorial.reasons.map((r, i) => (
                <div key={i} className="flex items-start gap-2 text-[12px] text-[#f5f5f7]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-[12px] text-[#71717a]">Select a clip candidate above to inspect its editorial breakdown.</p>
        )
      )}

      {/* CAPTIONS */}
      {tab === "captions" && (
        <div className="grid gap-3 md:grid-cols-[260px_1fr]">
          <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <label className="block space-y-1">
              <span className="text-[11px] text-[#a1a1aa]">Platform Safe Zone</span>
              <select value={safePlatform} onChange={e => setSafePlatform(e.target.value as SocialPlatformTarget)} className="h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11.5px] text-white">
                <option value="tiktok">TikTok UI</option>
                <option value="reels">Instagram Reels UI</option>
                <option value="youtube_shorts">YouTube Shorts UI</option>
              </select>
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-[#a1a1aa]"><span>Max chars / line</span><span className="font-mono">{maxChars}</span></div>
              <input type="range" min={14} max={40} value={maxChars} onChange={e => setMaxChars(Number(e.target.value))} className="w-full accent-[#d11a2a]" />
            </label>
            <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[10.5px] text-[#a1a1aa]">
              <strong>{safeZone.label}:</strong> Keep captions clear of top {safeZone.topPct}%, bottom {safeZone.bottomPct}%, and right {safeZone.rightPct}%.
            </div>
          </div>
          <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            {collisions.length > 0 ? (
              <div className="space-y-1 rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] p-2.5">
                {collisions.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-[11px] text-[#ff453a]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{c.message}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11.5px] text-[#30d158]">No overlapping subtitle cues detected.</div>
            )}
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {(activeCandidate?.captions ?? []).slice(0, 10).map(cue => {
                const lines = breakCaptionLines(cue.text, maxChars, 2);
                return (
                  <div key={cue.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11.5px]">
                    <span className="font-mono text-[10px] text-[#71717a]">{cue.start.toFixed(1)}s–{cue.end.toFixed(1)}s {cue.speaker ? `· ${cue.speaker}` : ""}</span>
                    <div className="mt-0.5 text-[#f5f5f7]">{lines.map((l, i) => <div key={i}>{l}</div>)}</div>
                  </div>
                );
              })}
              {(!activeCandidate || activeCandidate.captions.length === 0) && (
                <p className="text-[11.5px] text-[#71717a]">No captions loaded on the active clip.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FRAMING & KEYFRAMES */}
      {tab === "framing" && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#f5f5f7]">Interpolated Subject Track</span>
              <button
                type="button"
                onClick={() => {
                  const next: FaceTrackKeyframe = {
                    timeSec: Number(scrubTime.toFixed(2)),
                    cx: activeCandidate ? Math.max(0.05, Math.min(0.95, 0.5 - activeCandidate.panX / 80)) : 0.5,
                    cy: 0.38,
                    zoom: activeCandidate?.zoom ?? 120,
                    source: "manual",
                  };
                  setKeyframes(prev => [...prev.filter(k => Math.abs(k.timeSec - next.timeSec) > 0.15), next].sort((a, b) => a.timeSec - b.timeSec));
                }}
                className="rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10.5px] text-white cursor-pointer"
              >
                + Keyframe at {scrubTime.toFixed(1)}s
              </button>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[10.5px] text-[#a1a1aa]"><span>Scrub Preview</span><span className="font-mono">{scrubTime.toFixed(1)}s / {duration.toFixed(1)}s</span></div>
              <input type="range" min={0} max={duration} step={0.1} value={scrubTime} onChange={e => setScrubTime(Number(e.target.value))} className="w-full accent-[#d11a2a]" />
            </label>
            <div className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 font-mono text-[11px] text-[#f5f5f7]">
              <span>PanX: {interpolated.panX}% · Zoom: {interpolated.zoom}%</span>
              {onUpdateActiveFraming && activeCandidate && (
                <button type="button" onClick={() => onUpdateActiveFraming({ panX: interpolated.panX, zoom: Math.round(interpolated.zoom) })} className="text-[#ff453a] hover:underline cursor-pointer">Apply</button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {keyframes.map((kf, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-0.5 font-mono text-[10px] text-[#a1a1aa]">
                  {kf.timeSec.toFixed(1)}s ({Math.round(kf.cx * 100)}%)
                  {keyframes.length > 1 && (
                    <button type="button" onClick={() => setKeyframes(prev => prev.filter((_, i) => i !== idx))} className="text-[#71717a] hover:text-white cursor-pointer">×</button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="text-[11.5px] font-medium text-[#f5f5f7]">Per-Aspect Framing Profiles</div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(profiles) as AspectRatioId[]).map(ratio => {
                const p = profiles[ratio];
                return (
                  <div key={ratio} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 text-[11px]">
                    <div className="flex justify-between font-mono text-white"><span>{ratio}</span><span>{p.zoom}%</span></div>
                    <input
                      type="range"
                      min={100}
                      max={200}
                      value={p.zoom}
                      onChange={e => setProfiles(prev => ({ ...prev, [ratio]: { ...p, zoom: Number(e.target.value) } }))}
                      className="mt-1.5 w-full accent-[#d11a2a]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SERIES & BATCH */}
      {tab === "batch" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#f5f5f7]"><Bookmark className="h-3.5 w-3.5" /> Persistent Series Identities</div>
              <button type="button" onClick={() => void loadSeriesAndBatches()} className="text-[10.5px] text-[#a1a1aa] hover:text-white cursor-pointer"><RefreshCw className="h-3 w-3" /></button>
            </div>
            {seriesMigrationPending && <p className="text-[11px] text-[#ffd60a]">Saved series identities are temporarily unavailable. Please try again later.</p>}
            <div className="flex gap-2">
              <input value={seriesName} onChange={e => setSeriesName(e.target.value)} placeholder="Series name (e.g. Daily Studio Tips)" className="h-8 flex-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11.5px] text-white" />
              <label className="flex items-center gap-1 text-[10.5px] text-[#a1a1aa]"><input type="checkbox" checked={seriesShared} onChange={e => setSeriesShared(e.target.checked)} className="accent-[#d11a2a]" />Share</label>
              <button type="button" disabled={busy || !seriesName.trim()} onClick={() => void saveSeriesPreset()} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white disabled:opacity-40 cursor-pointer">Save</button>
            </div>
            <div className="space-y-1.5">
              {seriesPresets.map(p => (
                <div key={p.id} className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11.5px]">
                  <div>
                    <span className="font-medium text-[#f5f5f7]">{p.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-[#71717a]">{p.aspect_ratio}{p.is_shared ? " · Shared" : ""}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {onApplySeriesPreset && (
                      <button type="button" onClick={() => onApplySeriesPreset({ aspect: p.aspect_ratio, colorPreset: typeof p.config?.colorPreset === "string" ? p.config.colorPreset : undefined })} className="text-[10.5px] text-[#f5f5f7] hover:underline cursor-pointer">Apply</button>
                    )}
                    <button type="button" onClick={() => void deleteSeriesPreset(p.id)} className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
              {seriesPresets.length === 0 && <p className="text-[11px] text-[#71717a]">No saved series identities yet.</p>}
            </div>
          </div>

          <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#f5f5f7]"><Layers className="h-3.5 w-3.5" /> Durable Batch Render Queue</div>
            {batchMigrationPending && <p className="text-[11px] text-[#ffd60a]">Persistent batch history is temporarily unavailable. Please try again later.</p>}
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {approvedCandidates.map(c => {
                const checked = selectedBatchClipIds.includes(c.id);
                return (
                  <label key={c.id} className="flex items-center gap-2 text-[11.5px] text-[#f5f5f7] cursor-pointer">
                    <input type="checkbox" checked={checked} onChange={e => setSelectedBatchClipIds(prev => e.target.checked ? [...prev, c.id] : prev.filter(id => id !== c.id))} className="accent-[#d11a2a]" />
                    <span className="truncate">{c.title}</span>
                  </label>
                );
              })}
              {approvedCandidates.length === 0 && <p className="text-[11px] text-[#71717a]">Approve at least one clip candidate to queue a batch.</p>}
            </div>
            <div className="flex gap-2">
              <input value={batchName} onChange={e => setBatchName(e.target.value)} placeholder="Batch label" className="h-8 flex-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11.5px] text-white" />
              <button type="button" disabled={busy || selectedBatchClipIds.length === 0} onClick={() => void queueBatch()} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white disabled:opacity-40 cursor-pointer">Queue ({selectedBatchClipIds.length})</button>
            </div>
            {batches.length > 0 && (
              <div className="space-y-1.5 border-t border-white/[0.08] pt-2">
                {batches.map(b => (
                  <div key={b.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#f5f5f7]">{b.name}</span>
                      <span className="font-mono uppercase text-[#a1a1aa]">{b.status}</span>
                    </div>
                    <div className="text-[10px] text-[#71717a]">{b.jobs.length} worker job{b.jobs.length === 1 ? "" : "s"}</div>
                    {b.jobs.map(j=><div key={j.id} className="mt-2 border-t border-white/10 pt-2"><div className="flex flex-wrap items-center gap-2"><span>{j.status} · {j.progress}%</span><div className="h-1.5 min-w-[50px] flex-1 rounded bg-white/10"><div className="h-full rounded bg-[#ff5468]" style={{width:Math.max(0,Math.min(100,j.progress))+"%"}}/></div>{j.status==="queued"&&<button disabled={busy} onClick={()=>void jobAction(j,"cancel")} className="rounded-full border border-white/15 px-2 py-1">Cancel</button>}{j.ready&&<button disabled={busy} onClick={()=>void jobAction(j,"download")} className="rounded-full border border-white/15 px-2 py-1">Download</button>}{["failed","cancelled"].includes(j.status)&&j.clipId&&<button disabled={busy} onClick={()=>void jobAction(j,"retry")} className="rounded-full border border-white/15 px-2 py-1">Retry</button>}</div>{j.errorMessage&&<p className="mt-1 text-xs text-rose-300">{j.errorMessage}</p>}</div>)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
