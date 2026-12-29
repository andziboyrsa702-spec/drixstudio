"use client";

import { useEffect, useState } from "react";
import { Calendar, Download, ExternalLink, RefreshCw, RotateCcw, Trash2, XCircle } from "lucide-react";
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

export function PublishingCalendarPanel({
  onScheduleDate
}: {
  onScheduleDate?: (isoDateTimeLocal: string) => void;
}) {
  const [jobs, setJobs] = useState<PublishingJobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(true);
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const [statusMsg, setStatusMsg] = useState("");
  const [calMonth, setCalMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [draggedJobId, setDraggedJobId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleValue, setRescheduleValue] = useState("");

  function exportIcsReminders() {
    const scheduled = jobs.filter((j) => j.scheduled_for && j.status !== "published" && j.status !== "cancelled");
    if (!scheduled.length) {
      setStatusMsg("No scheduled releases to export.");
      return;
    }
    const stamp = (d: Date) => `${d.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
    const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\n/g, "\\n");
    const body =
      "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//DRIX//Publishing//EN\r\n" +
      scheduled
        .map(
          (r) =>
            `BEGIN:VEVENT\r\nUID:${r.id}@drix\r\nDTSTAMP:${stamp(new Date())}\r\nDTSTART:${stamp(new Date(r.scheduled_for!))}\r\nDURATION:PT30M\r\nSUMMARY:${esc(`Publish: ${r.metadata?.title || r.platform}`)}\r\nDESCRIPTION:${esc(r.platform)}\r\nBEGIN:VALARM\r\nTRIGGER:-PT15M\r\nACTION:DISPLAY\r\nDESCRIPTION:Publish soon\r\nEND:VALARM\r\nEND:VEVENT\r\n`
        )
        .join("") +
      "END:VCALENDAR\r\n";
    const blob = new Blob([body], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "release-reminders.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setStatusMsg(`Exported ${scheduled.length} calendar reminder${scheduled.length === 1 ? "" : "s"}.`);
  }

  const calYear = calMonth.getFullYear();
  const calM = calMonth.getMonth();
  const firstDayOffset = (new Date(calYear, calM, 1).getDay() + 6) % 7;
  const calStart = new Date(calYear, calM, 1 - firstDayOffset);
  const isoDay = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const todayIso = isoDay(new Date());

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

  async function moveJobToDay(jobId: string, dayIso: string) {
    const existing = jobs.find((j) => j.id === jobId);
    if (!existing) return;
    const prevTime = existing.scheduled_for ? existing.scheduled_for.slice(11, 16) : "09:00";
    const nextIso = new Date(`${dayIso}T${prevTime}:00`).toISOString();
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, scheduled_for: nextIso } : j)));
    const ok = await fetch("/api/publishing/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: jobId, action: "reschedule", scheduledFor: nextIso, timezone })
    }).then((r) => r.ok);
    if (ok) {
      setStatusMsg(`Rescheduled "${existing.metadata?.title || existing.platform}" to ${dayIso} at ${prevTime}.`);
      await loadJobs();
    } else {
      setStatusMsg("Could not reschedule job on server.");
      await loadJobs();
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Scheduled / Queued", String(counts.scheduled)],
          ["Published", String(counts.published)],
          ["Needs Attention", String(counts.attention)]
        ].map(([label, val]) => (
          <div key={label} className="rounded-[20px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
            <div className="font-mono text-[10px] uppercase text-[#b3aab6]">{label}</div>
            <div className="mt-1 text-2xl font-bold text-[#fbf9fc]">{val}</div>
          </div>
        ))}
      </div>

      {/* Interactive Monthly Release Calendar */}
      <section className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[#fbf9fc]">
            {calMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              className="h-8 w-8 rounded-full border border-white/[0.12] bg-white/[0.06] text-sm text-white hover:bg-white/[0.14] cursor-pointer"
              aria-label="Previous month"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setCalMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
              className="h-8 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[11px] font-medium text-white hover:bg-white/[0.14] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              className="h-8 w-8 rounded-full border border-white/[0.12] bg-white/[0.06] text-sm text-white hover:bg-white/[0.14] cursor-pointer"
              aria-label="Next month"
            >
              ›
            </button>
            <button
              type="button"
              onClick={exportIcsReminders}
              className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[11px] font-medium text-white hover:bg-white/[0.14] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export reminders (.ics)
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <small key={day} className="text-center text-[10.5px] font-medium text-[#b3aab6]">{day}</small>
          ))}
          {Array.from({ length: 42 }, (_, idx) => {
            const d = new Date(calStart.getFullYear(), calStart.getMonth(), calStart.getDate() + idx);
            const k = isoDay(d);
            const isToday = k === todayIso;
            const otherMonth = d.getMonth() !== calM;
            const isOver = dragOverDay === k;
            const dayJobs = jobs.filter((j) => j.scheduled_for && j.scheduled_for.startsWith(k));
            return (
              <div
                key={k}
                onClick={() => {
                  if (onScheduleDate) onScheduleDate(`${k}T09:00`);
                }}
                onDragOver={(e) => {
                  if (!draggedJobId) return;
                  e.preventDefault();
                  if (dragOverDay !== k) setDragOverDay(k);
                }}
                onDragLeave={() => {
                  if (dragOverDay === k) setDragOverDay(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverDay(null);
                  const id = draggedJobId || e.dataTransfer.getData("text/plain");
                  setDraggedJobId(null);
                  if (id) void moveJobToDay(id, k);
                }}
                title={onScheduleDate ? `Click to schedule a release on ${k} at 09:00` : undefined}
                className={`min-h-[76px] min-w-0 rounded-[14px] border p-1.5 transition cursor-pointer ${
                  isOver
                    ? "border-white bg-[#ff5468]/30 ring-1 ring-white/60"
                    : isToday
                      ? "border-[#ff5468] bg-[#ff5468]/15"
                      : "border-white/[0.06] bg-white/[0.03] hover:border-white/[0.18] hover:bg-white/[0.06]"
                } ${otherMonth ? "opacity-35" : ""}`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#fbf9fc]">
                  <span>{d.getDate()}</span>
                  {onScheduleDate && !otherMonth && (
                    <span className="text-[10px] font-normal text-[#b3aab6]">+</span>
                  )}
                </div>
                {dayJobs.slice(0, 3).map((j) => (
                  <div
                    key={j.id}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      setDraggedJobId(j.id);
                      e.dataTransfer.setData("text/plain", j.id);
                    }}
                    onDragEnd={() => {
                      setDraggedJobId(null);
                      setDragOverDay(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setRescheduleId(j.id);
                      setRescheduleValue(j.scheduled_for ? j.scheduled_for.slice(0, 16) : `${k}T09:00`);
                    }}
                    title="Drag to another day to reschedule, or click to edit time"
                    className={`mt-1 truncate rounded-[7px] px-1.5 py-0.5 text-[9.5px] font-medium text-white cursor-grab active:cursor-grabbing ${
                      j.status === "published"
                        ? "bg-[#34d373]/30 text-[#9bf0b8]"
                        : "bg-gradient-to-b from-[#ff5468]/90 to-[#c4122f]/90"
                    }`}
                  >
                    {j.scheduled_for ? `${j.scheduled_for.slice(11, 16)} ` : ""}{j.metadata?.title || j.platform}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-[#b3aab6]">
          Click any calendar day to schedule a new release there at 09:00. Drag a release pill to another day to reschedule it, or click a pill to change its time.
        </p>
      </section>

      <section className="rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f5f7]">
            <Calendar className="h-4 w-4" /> Publishing Queue &amp; Job History
          </div>
          <div className="flex items-center gap-2">
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#f5f5f7] outline-none [color-scheme:dark]"
            >
              {Array.from(new Set([timezone, "UTC", "Africa/Johannesburg", "Europe/London", "America/New_York", "America/Los_Angeles"])).map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadJobs()}
              className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2 text-[10px] text-[#f5f5f7] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {!tableReady && (
          <div className="m-4 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-3 text-[11px] text-[#a1a1aa]">
            Scheduled publishing and job history are temporarily unavailable. Please try again later.
          </div>
        )}

        {jobs.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#71717a]">
            {loading ? "Loading publication queue…" : "No scheduled or completed jobs yet."}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {jobs.map((job) => (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-xs font-medium text-[#f5f5f7]">
                      {job.metadata?.title || "Untitled Release"}
                    </span>
                    <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#a1a1aa]">
                      {job.platform}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${job.status === "published" ? "border-white/25 text-[#f5f5f7]" : job.status === "dead_letter" || job.status === "failed" ? "border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] text-[#ff453a]" : "border-white/[0.08] text-[#a1a1aa]"}`}>
                      {publishingStatusLabel(job.status)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#71717a]">
                    <span>{formatScheduledInTimezone(job.scheduled_for, timezone)}</span>
                    <span>Attempt {job.attempt_count}/{job.max_attempts}</span>
                    <span>ID {job.id.slice(0, 8)}</span>
                  </div>
                  {job.error_message && (
                    <div className="mt-1 text-[10.5px] text-[#ff453a]">{job.error_message}</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {job.published_url && (
                    <a
                      href={job.published_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 text-[10px] text-[#f5f5f7]"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {(job.status === "failed" || job.status === "dead_letter") && (
                    <button
                      type="button"
                      onClick={() => void updateJob(job.id, "retry")}
                      className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2 text-[10px] text-[#f5f5f7] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Retry
                    </button>
                  )}
                  {(job.status === "scheduled" || job.status === "queued") && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(rescheduleId === job.id ? null : job.id);
                          setRescheduleValue(job.scheduled_for ? job.scheduled_for.slice(0, 16) : "");
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.12] bg-white/[0.06] px-2 text-[10px] text-[#f5f5f7] hover:bg-white/[0.12] cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateJob(job.id, "cancel")}
                        className="inline-flex h-7 items-center gap-1 rounded border border-white/[0.08] px-2 text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
                      >
                        <XCircle className="h-3 w-3" /> Cancel
                      </button>
                    </>
                  )}
                  {(job.status === "draft" || job.status === "cancelled" || job.status === "dead_letter") && (
                    <button
                      type="button"
                      onClick={() => void deleteDraft(job.id)}
                      className="rounded border border-white/[0.08] p-1.5 text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                {rescheduleId === job.id && (
                  <div className="mt-2 flex w-full flex-wrap items-center gap-2 border-t border-white/[0.08] pt-2">
                    <input
                      type="datetime-local"
                      value={rescheduleValue}
                      onChange={(e) => setRescheduleValue(e.target.value)}
                      className="h-8 rounded-[10px] border border-white/[0.14] bg-black/45 px-2.5 font-mono text-[11px] text-white outline-none [color-scheme:dark]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!rescheduleValue) return;
                        void updateJob(job.id, "reschedule", new Date(rescheduleValue).toISOString());
                        setRescheduleId(null);
                      }}
                      className="h-8 rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3.5 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Save time
                    </button>
                    <button
                      type="button"
                      onClick={() => setRescheduleId(null)}
                      className="h-8 rounded-full border border-white/[0.12] px-3 text-[11px] text-[#b3aab6] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {statusMsg && <div className="border-t border-white/[0.08] px-4 py-2 text-[10.5px] text-[#a1a1aa]">{statusMsg}</div>}
      </section>
    </div>
  );
}
