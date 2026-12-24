"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  HardDrive,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import {
  buildRssEpisodeItemXml,
  detectTranscriptCutProposals,
  extractNotableQuotes,
  renameSpeakerInTranscript,
  searchTranscript,
  validatePodcastRssMetadata,
  type DirectorMode,
} from "@/lib/podcast-pro-engine";
import {
  clearRecoveryRecording,
  getLocalStorageQuota,
  listRecoverySessions,
  type RecoveredRecordingMeta,
} from "@/lib/podcast-recovery-db";
import type { TranscriptSegment } from "@/lib/shorts-engine";
import { formatBytes } from "@/lib/timecode";

type ProTab = "director" | "episode" | "handoff" | "recovery";

type RenderHistoryJob = {
  id: string;
  status: string;
  progress: number;
  sizeBytes: number | null;
  errorMessage: string | null;
  downloadUrl: string | null;
  createdAt: string;
};

export function PodcastProWorkbench({
  projectId,
  sourceAssetId,
  projectName,
  transcript,
  onReplaceTranscript,
  durationSec,
}: {
  projectId: string;
  sourceAssetId: string;
  projectName: string;
  transcript: TranscriptSegment[];
  onReplaceTranscript?: (next: TranscriptSegment[]) => void;
  durationSec: number;
}) {
  const [tab, setTab] = useState<ProTab>("director");
  const [directorMode, setDirectorMode] = useState<DirectorMode>("assisted");
  const [txQuery, setTxQuery] = useState("");
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");

  // Episode metadata & RSS
  const [epTitle, setEpTitle] = useState(projectName || "Untitled Episode");
  const [epDesc, setEpDesc] = useState("");
  const [epAuthor, setEpAuthor] = useState("");
  const [epSeason, setEpSeason] = useState("1");
  const [epNumber, setEpNumber] = useState("1");
  const [epExplicit, setEpExplicit] = useState(false);
  const [epAudioUrl, setEpAudioUrl] = useState("");
  const [epMigrationPending, setEpMigrationPending] = useState(false);
  const [epStatus, setEpStatus] = useState("");

  // Handoff state
  const [handoffSelected, setHandoffSelected] = useState<number[]>([]);
  const [handoffResultHref, setHandoffResultHref] = useState("");
  const [handoffMsg, setHandoffMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Recovery & durable export history
  const [recoverySessions, setRecoverySessions] = useState<RecoveredRecordingMeta[]>([]);
  const [quota, setQuota] = useState<{ usedBytes: number; quotaBytes: number; pct: number } | null>(null);
  const [history, setHistory] = useState<RenderHistoryJob[]>([]);

  const proposals = useMemo(() => detectTranscriptCutProposals(transcript), [transcript]);
  const filteredTranscript = useMemo(() => searchTranscript(transcript, txQuery), [transcript, txQuery]);
  const quotes = useMemo(() => extractNotableQuotes(transcript, 6), [transcript]);

  const rssValidation = useMemo(
    () =>
      validatePodcastRssMetadata({
        title: epTitle,
        description: epDesc,
        author: epAuthor,
        seasonNumber: Number(epSeason) || null,
        episodeNumber: Number(epNumber) || null,
        explicit: epExplicit,
        durationSec,
        hasArtwork: false,
        hasAudioExport: history.some(j => j.status === "succeeded"),
        audioUrl: epAudioUrl.trim() || undefined,
      }),
    [epTitle, epDesc, epAuthor, epSeason, epNumber, epExplicit, durationSec, history, epAudioUrl]
  );

  const loadEpisode = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/podcast/episodes?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" });
      const data = await res.json();
      setEpMigrationPending(Boolean(data.migrationPending));
      if (data.episode) {
        setEpTitle(data.episode.title || projectName);
        setEpDesc(data.episode.description || "");
        setEpAuthor(data.episode.author || "");
        setEpSeason(data.episode.season_number ? String(data.episode.season_number) : "1");
        setEpNumber(data.episode.episode_number ? String(data.episode.episode_number) : "1");
        setEpExplicit(Boolean(data.episode.explicit));
      }
    } catch {
      // ignore
    }
  }, [projectId, projectName]);

  const loadRecoveryAndHistory = useCallback(async () => {
    const [sessions, q] = await Promise.all([listRecoverySessions(), getLocalStorageQuota()]);
    setRecoverySessions(sessions);
    setQuota(q);
    if (projectId) {
      try {
        const res = await fetch(`/api/podcast/history?projectId=${encodeURIComponent(projectId)}`, { cache: "no-store" });
        const data = await res.json();
        if (res.ok && Array.isArray(data.jobs)) setHistory(data.jobs);
      } catch {
        // ignore
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (tab === "episode") void loadEpisode();
    if (tab === "recovery") void loadRecoveryAndHistory();
  }, [tab, loadEpisode, loadRecoveryAndHistory]);

  async function saveEpisode() {
    if (!projectId) return;
    setBusy(true); setEpStatus("");
    try {
      const res = await fetch("/api/podcast/episodes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: epTitle,
          description: epDesc,
          author: epAuthor,
          season_number: Number(epSeason) || null,
          episode_number: Number(epNumber) || null,
          explicit: epExplicit,
          duration_sec: durationSec,
          audio_url: epAudioUrl.trim() || undefined,
          has_audio_export: history.some(j => j.status === "succeeded"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save episode details.");
      setEpStatus("Episode metadata saved.");
    } catch (err) {
      setEpStatus(err instanceof Error ? err.message : "Could not save episode metadata.");
    } finally { setBusy(false); }
  }

  async function sendToShorts() {
    if (!projectId || !sourceAssetId || handoffSelected.length === 0) return;
    setBusy(true); setHandoffMsg(""); setHandoffResultHref("");
    try {
      const moments = handoffSelected.map(idx => {
        const q = quotes[idx];
        return {
          start: Math.max(0, q.startSec - 1),
          end: Math.min(durationSec > 0 ? durationSec : q.endSec + 20, q.endSec + 18),
          title: q.text.slice(0, 56),
          hook: q.text,
          score: 78,
        };
      });
      const res = await fetch("/api/podcast/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, sourceAssetId, moments, transcript }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send moments to Shorts Factory.");
      setHandoffResultHref(data.href || `/shorts?project=${encodeURIComponent(projectId)}`);
      setHandoffMsg(`Sent ${data.created} clip candidate(s) to Shorts Factory — existing media and transcript reused.`);
      setHandoffSelected([]);
    } catch (err) {
      setHandoffMsg(err instanceof Error ? err.message : "Handoff failed.");
    } finally { setBusy(false); }
  }

  function copyRssXml() {
    const xml = buildRssEpisodeItemXml({
      title: epTitle,
      description: epDesc,
      author: epAuthor,
      seasonNumber: Number(epSeason) || null,
      episodeNumber: Number(epNumber) || null,
      explicit: epExplicit,
      durationSec,
      hasArtwork: false,
      hasAudioExport: history.some(j => j.status === "succeeded"),
      audioUrl: epAudioUrl.trim() || undefined,
    });
    void navigator.clipboard.writeText(xml);
    setEpStatus("RSS <item> XML copied to clipboard.");
  }

  const fieldCls = "h-8 w-full rounded-lg border border-white/[0.11] bg-white/[0.04] px-2.5 text-[11.5px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/50";

  return (
    <section className="glass-panel mt-4 space-y-3 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
        <div>
          <h3 className="text-[13px] font-semibold text-[#f5f5f7]">Production Suite</h3>
          <p className="text-[11px] text-[#71717a]">Director modes, non-destructive transcript review, RSS validation, Shorts handoff, local recovery and export history.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] p-0.5 text-[11px]">
          {([
            ["director", "Director & Transcript"],
            ["episode", "Episode & RSS"],
            ["handoff", "Send to Shorts"],
            ["recovery", "Recovery & Exports"],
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

      {/* DIRECTOR & TRANSCRIPT */}
      {tab === "director" && (
        <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
          <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#71717a]">Director Operating Mode</div>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {(["automatic", "assisted", "manual"] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDirectorMode(mode)}
                    className={`rounded border px-2 py-1 text-[11px] capitalize cursor-pointer ${directorMode === mode ? "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10.5px] text-[#71717a]">
                {directorMode === "automatic" ? "Applies voice-activity angle cuts automatically." : directorMode === "assisted" ? "Stages angle suggestions for operator review before committing." : "Operator retains full manual angle control."}
              </p>
            </div>

            <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <div className="text-[11px] font-medium text-[#f5f5f7]">Non-Destructive Cut Proposals ({proposals.length})</div>
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {proposals.slice(0, 8).map(p => (
                  <div key={p.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-[10.5px] text-[#a1a1aa]">
                    <span className="font-mono text-[#ffd60a]">{p.kind.replace("_", " ")}</span> · {p.startSec.toFixed(1)}s — {p.text}
                  </div>
                ))}
                {proposals.length === 0 && <p className="text-[11px] text-[#71717a]">No filler phrases or long silence gaps flagged.</p>}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#71717a]" />
                <input value={txQuery} onChange={e => setTxQuery(e.target.value)} placeholder="Search transcript or speaker…" className={`${fieldCls} pl-8`} />
              </div>
              {onReplaceTranscript && (
                <>
                  <input value={renameFrom} onChange={e => setRenameFrom(e.target.value)} placeholder="Old speaker" className="h-8 w-28 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white" />
                  <input value={renameTo} onChange={e => setRenameTo(e.target.value)} placeholder="New name" className="h-8 w-28 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-white" />
                  <button
                    type="button"
                    disabled={!renameFrom.trim() || !renameTo.trim()}
                    onClick={() => {
                      onReplaceTranscript(renameSpeakerInTranscript(transcript, renameFrom, renameTo));
                      setRenameFrom(""); setRenameTo("");
                    }}
                    className="h-8 rounded border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-2.5 text-[11px] text-white disabled:opacity-40 cursor-pointer"
                  >
                    Rename
                  </button>
                </>
              )}
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {filteredTranscript.slice(0, 30).map(seg => (
                <div key={seg.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11.5px]">
                  <div className="font-mono text-[10px] text-[#71717a]">{seg.start.toFixed(1)}s · {seg.speaker || "Speaker"}</div>
                  <div className="text-[#f5f5f7]">{seg.text}</div>
                </div>
              ))}
              {filteredTranscript.length === 0 && <p className="py-4 text-center text-[11.5px] text-[#71717a]">No transcript lines match.</p>}
            </div>
          </div>
        </div>
      )}

      {/* EPISODE & RSS */}
      {tab === "episode" && (
        <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            {epMigrationPending && <p className="text-[11px] text-[#ffd60a]">Saved episode metadata is temporarily unavailable. Please try again later.</p>}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="space-y-1"><span className="text-[11px] text-[#a1a1aa]">Episode Title</span><input value={epTitle} onChange={e => setEpTitle(e.target.value)} className={fieldCls} /></label>
              <label className="space-y-1"><span className="text-[11px] text-[#a1a1aa]">Host / Author</span><input value={epAuthor} onChange={e => setEpAuthor(e.target.value)} className={fieldCls} /></label>
              <label className="space-y-1"><span className="text-[11px] text-[#a1a1aa]">Season</span><input type="number" min={1} value={epSeason} onChange={e => setEpSeason(e.target.value)} className={fieldCls} /></label>
              <label className="space-y-1"><span className="text-[11px] text-[#a1a1aa]">Episode Number</span><input type="number" min={1} value={epNumber} onChange={e => setEpNumber(e.target.value)} className={fieldCls} /></label>
            </div>
            <label className="block space-y-1"><span className="text-[11px] text-[#a1a1aa]">Description</span><textarea rows={2} value={epDesc} onChange={e => setEpDesc(e.target.value)} className="w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-[11.5px] text-white" /></label>
            <label className="block space-y-1"><span className="text-[11px] text-[#a1a1aa]">External Host Audio Enclosure URL (optional)</span><input value={epAudioUrl} onChange={e => setEpAudioUrl(e.target.value)} placeholder="https://" className={fieldCls} /></label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11.5px] text-[#f5f5f7]"><input type="checkbox" checked={epExplicit} onChange={e => setEpExplicit(e.target.checked)} className="accent-[#d11a2a]" /> Explicit content flag</label>
              <div className="flex items-center gap-2">
                <button type="button" onClick={copyRssXml} className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.11] px-3 text-[11px] text-[#f5f5f7] cursor-pointer"><Copy className="h-3 w-3" /> Copy RSS XML</button>
                <button type="button" disabled={busy} onClick={() => void saveEpisode()} className="h-8 rounded bg-[#d11a2a] px-3 text-[11px] font-medium text-white disabled:opacity-40 cursor-pointer">Save Metadata</button>
              </div>
            </div>
            {epStatus && <p className="text-[11px] text-[#30d158]">{epStatus}</p>}
          </div>

          <div className="space-y-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#f5f5f7]">RSS Readiness Validator</span>
              <span className={`font-mono text-[10px] uppercase ${rssValidation.valid ? "text-[#30d158]" : "text-[#ffd60a]"}`}>{rssValidation.valid ? "Valid" : `${rssValidation.issues.length} item(s)`}</span>
            </div>
            {rssValidation.issues.map((issue, idx) => (
              <div key={idx} className="text-[11px] text-[#a1a1aa]">• {issue}</div>
            ))}
            {rssValidation.valid && <div className="flex items-center gap-1.5 text-[11px] text-[#30d158]"><Check className="h-3.5 w-3.5" /> Ready for external podcast hosting.</div>}
          </div>
        </div>
      )}

      {/* HANDOFF TO SHORTS */}
      {tab === "handoff" && (
        <div className="space-y-3 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[12px] font-medium text-[#f5f5f7]">Direct Podcast-to-Shorts Handoff</div>
              <p className="text-[11px] text-[#71717a]">Reuses your original episode video, transcript, speaker identities and word timings — zero duplicate upload or transcription.</p>
            </div>
            <button
              type="button"
              disabled={busy || !sourceAssetId || handoffSelected.length === 0}
              onClick={() => void sendToShorts()}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3.5 text-[11.5px] font-medium text-white disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3 w-3" /> Send {handoffSelected.length} to Shorts Factory
            </button>
          </div>

          {handoffMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px] text-[#f5f5f7]">
              <span>{handoffMsg}</span>
              {handoffResultHref && <Link href={handoffResultHref} className="font-medium text-white hover:underline">Open in Shorts Factory →</Link>}
            </div>
          )}

          <div className="space-y-1.5">
            {quotes.map((q, idx) => {
              const checked = handoffSelected.includes(idx);
              return (
                <label key={q.id} className={`flex items-start gap-2.5 rounded border px-3 py-2 text-[11.5px] cursor-pointer ${checked ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)]" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)]"}`}>
                  <input type="checkbox" checked={checked} onChange={e => setHandoffSelected(prev => e.target.checked ? [...prev, idx] : prev.filter(i => i !== idx))} className="mt-0.5 accent-[#d11a2a]" />
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] text-[#71717a]">{q.startSec.toFixed(1)}s · {q.speaker}</div>
                    <div className="text-[#f5f5f7]">{q.text}</div>
                  </div>
                </label>
              );
            })}
            {quotes.length === 0 && <p className="text-[11.5px] text-[#71717a]">Transcribe the episode first to extract moments for Shorts Factory.</p>}
          </div>
        </div>
      )}

      {/* RECOVERY & EXPORTS */}
      {tab === "recovery" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-2.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#f5f5f7]"><HardDrive className="h-3.5 w-3.5" /> Local Browser Recovery</div>
              <button type="button" onClick={() => void loadRecoveryAndHistory()} className="text-[#a1a1aa] hover:text-white cursor-pointer"><RefreshCw className="h-3 w-3" /></button>
            </div>
            <p className="text-[10.5px] text-[#71717a]">Local IndexedDB recovery protects against browser crashes and never overwrites prior takes. It is <strong>not</strong> cloud backup until uploaded to project storage.</p>
            {quota && (
              <div className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 font-mono text-[10.5px] text-[#a1a1aa]">
                Browser storage: {formatBytes(quota.usedBytes)} / {formatBytes(quota.quotaBytes)} ({quota.pct}%)
              </div>
            )}
            <div className="space-y-1.5">
              {recoverySessions.map(s => (
                <div key={s.sessionId} className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]">
                  <div>
                    <div className="font-mono text-[#f5f5f7]">{new Date(s.startedAt).toLocaleString()}</div>
                    <div className="text-[10px] text-[#71717a]">{s.chunkCount} chunks · {formatBytes(s.totalBytes || 0)} · Local only</div>
                  </div>
                  <button type="button" onClick={() => { void clearRecoveryRecording(s.sessionId).then(() => void loadRecoveryAndHistory()); }} className="text-[#71717a] hover:text-[#ff453a] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              {recoverySessions.length === 0 && <p className="text-[11px] text-[#71717a]">No unrecovered local takes stored.</p>}
            </div>
          </div>

          <div className="space-y-2.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
            <div className="text-[12px] font-medium text-[#f5f5f7]">Durable Export History</div>
            <p className="text-[10.5px] text-[#71717a]">Backed by persistent <code>render_jobs</code> and signed private downloads. <Link href="/audio" className="text-[#f5f5f7] underline">Open Audio Studio</Link> for full multitrack DSP mastering.</p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {history.map(job => (
                <div key={job.id} className="flex items-center justify-between rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11px]">
                  <div>
                    <div className="font-mono text-[#f5f5f7]">{job.status} · {job.progress}%</div>
                    <div className="text-[10px] text-[#71717a]">{new Date(job.createdAt).toLocaleString()}{job.sizeBytes ? ` · ${formatBytes(job.sizeBytes)}` : ""}</div>
                  </div>
                  {job.downloadUrl && (
                    <a href={job.downloadUrl} download className="inline-flex items-center gap-1 rounded border border-white/[0.11] px-2 py-0.5 text-[10.5px] text-white hover:border-white/[0.16]"><Download className="h-3 w-3" /> MP4</a>
                  )}
                </div>
              ))}
              {history.length === 0 && <p className="text-[11px] text-[#71717a]">No durable exports recorded yet for this project.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
