"use client";

import { useEffect, useState } from "react";
import { Calendar, ExternalLink, RefreshCw, RotateCcw, Trash2, XCircle } from "lucide-react";
import { formatScheduledInTimezone, publishingStatusLabel, type PublishingJobStatus } from "@/lib/publishing-engine";

export type PublishingJobRecord = {
  id: string;
  platform: string;
  status: PublishingJobStatus;
  progress_percent: number;
  scheduled_for: string | null;
  timezone: string;
  metadata: { title?: string; visibility?: string };
  published_url: string | null;
  error_message: string | null;
  attempt_count: number;
  max_attempts: number;
  idempotency_key: string;
  created_at: string;
};

export function PublishingCalendarPanel() {
  const [jobs, setJobs] = useState<PublishingJobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(true);
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const [statusMsg, setStatusMsg] = useState("");

  async function loadJobs() {
    setLoading(true);
    try {
      const res = await fetch("/api/publishing/jobs");
      const json = (await res.json()) as { jobs?: PublishingJobRecord[]; tableReady?: boolean };
      setJobs(json.jobs ?? []);
      setTableReady(json.tableReady !== false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadJobs();
  }, []);

  async function updateJob(id: string, action: "cancel" | "retry" | "reschedule", scheduledFor?: string) {
    const res = await fetch("/api/publishing/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, scheduledFor, timezone })
    });
    if (res.ok) {
      setStatusMsg(`Job ${action} updated.`);
      await loadJobs();
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setStatusMsg(json.error || "Could not update job.");
    }
  }

  async function deleteDraft(id: string) {
    const res = await fetch(`/api/publishing/jobs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== id));
      setStatusMsg("Removed job entry.");
    }
  }

  const counts = {
    scheduled: jobs.filter((j) => j.status === "scheduled" || j.status === "queued").length,
    published: jobs.filter((j) => j.status === "published").length,
    attention: jobs.filter((j) => j.status === "failed" || j.status === "dead_letter").length
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Scheduled / Queued", String(counts.scheduled)],
          ["Published", String(counts.published)],
          ["Needs Attention", String(counts.attention)]
        ].map(([label, val]) => (
          <div key={label} className="rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-4">
            <div className="font-mono text-[10px] uppercase text-[#6e6e6e]">{label}</div>
            <div className="mt-1 text-2xl font-semibold text-[#f4f4f4]">{val}</div>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d1d1d] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f4f4f4]">
            <Calendar className="h-4 w-4" /> Publishing Queue &amp; Job History
          </div>
          <div className="flex items-center gap-2">
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-7 rounded border border-[#242424] bg-[#070707] px-2 text-[10px] text-[#d4d4d4] outline-none [color-scheme:dark]"
            >
              {Array.from(new Set([timezone, "UTC", "Africa/Johannesburg", "Europe/London", "America/New_York", "America/Los_Angeles"])).map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadJobs()}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] px-2 text-[10px] text-[#d4d4d4] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {!tableReady && (
          <div className="m-4 rounded border border-[#2d2d2d] bg-[#141416] p-3 text-[11px] text-[#a3a3a3]">
            Apply migration <code className="font-mono text-[#f4f4f4]">20261223000200_publishing_delivery_platform.sql</code> to enable persistent server-side scheduling and job history.
          </div>
        )}

        {jobs.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6e6e6e]">
            {loading ? "Loading publication queue…" : "No scheduled or completed jobs yet."}
          </div>
        ) : (
          <div className="divide-y divide-[#1a1a1a]">
            {jobs.map((job) => (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-xs font-medium text-[#f4f4f4]">
                      {job.metadata?.title || "Untitled Release"}
                    </span>
                    <span className="rounded border border-[#242424] bg-[#070707] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#a3a3a3]">
                      {job.platform}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${job.status === "published" ? "border-white/25 text-[#f4f4f4]" : job.status === "dead_letter" || job.status === "failed" ? "border-[#4a1c20] bg-[#1a0b0c] text-[#ed1c2b]" : "border-[#242424] text-[#8a8a8a]"}`}>
                      {publishingStatusLabel(job.status)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#6e6e6e]">
                    <span>{formatScheduledInTimezone(job.scheduled_for, timezone)}</span>
                    <span>Attempt {job.attempt_count}/{job.max_attempts}</span>
                    <span>ID {job.id.slice(0, 8)}</span>
                  </div>
                  {job.error_message && (
                    <div className="mt-1 text-[10.5px] text-[#ff9aa2]">{job.error_message}</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {job.published_url && (
                    <a
                      href={job.published_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] px-2.5 text-[10px] text-[#f4f4f4]"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {(job.status === "failed" || job.status === "dead_letter") && (
                    <button
                      type="button"
                      onClick={() => void updateJob(job.id, "retry")}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] px-2 text-[10px] text-[#f4f4f4] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Retry
                    </button>
                  )}
                  {(job.status === "scheduled" || job.status === "queued") && (
                    <button
                      type="button"
                      onClick={() => void updateJob(job.id, "cancel")}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#242424] px-2 text-[10px] text-[#a3a3a3] hover:text-white cursor-pointer"
                    >
                      <XCircle className="h-3 w-3" /> Cancel
                    </button>
                  )}
                  {(job.status === "draft" || job.status === "cancelled" || job.status === "dead_letter") && (
                    <button
                      type="button"
                      onClick={() => void deleteDraft(job.id)}
                      className="rounded border border-[#242424] p-1.5 text-[#7a7a7a] hover:text-[#ed1c2b] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {statusMsg && <div className="border-t border-[#1d1d1d] px-4 py-2 text-[10.5px] text-[#a3a3a3]">{statusMsg}</div>}
      </section>
    </div>
  );
}
