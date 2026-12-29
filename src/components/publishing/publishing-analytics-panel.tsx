"use client";

import { useEffect, useState } from "react";
import { BarChart3, Download, ExternalLink, RefreshCw } from "lucide-react";
import { exportPublishingReportCsv } from "@/lib/publishing-engine";

type AnalyticsItem = {
  jobId: string;
  platform: string;
  title: string;
  status: string;
  publishedAt: string | null;
  publishedUrl: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  metricsAvailable: boolean;
};

export function PublishingAnalyticsPanel() {
  const [items, setItems] = useState<AnalyticsItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/publishing/analytics");
      const json = (await res.json().catch(() => ({}))) as { items?: AnalyticsItem[] };
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const totals = items.reduce(
    (acc, item) => ({
      views: acc.views + (item.views ?? 0),
      likes: acc.likes + (item.likes ?? 0),
      comments: acc.comments + (item.comments ?? 0)
    }),
    { views: 0, likes: 0, comments: 0 }
  );

  function downloadCsv() {
    const csv = exportPublishingReportCsv(items);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "drix-publishing-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Published Releases", String(items.length)],
          ["Reported Views", totals.views.toLocaleString()],
          ["Reported Likes", totals.likes.toLocaleString()],
          ["Reported Comments", totals.comments.toLocaleString()]
        ].map(([label, val]) => (
          <div key={label} className="rounded-[22px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_44px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <div className="text-[11px] font-medium text-[#b3aab6]">{label}</div>
            <div className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#fbf9fc] tabular-nums">{val}</div>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] px-5 py-3.5">
          <div className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.015em] text-[#fbf9fc]">
            <BarChart3 className="h-4 w-4 text-[#ff5468]" /> Performance Report (Verified Provider Data Only)
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.07] px-3 text-[11px] font-medium text-[#fbf9fc] hover:bg-white/[0.13] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3.5 text-[11px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-6px_rgba(224,32,58,0.6)] hover:brightness-110 cursor-pointer"
            >
              <Download className="h-3 w-3" /> Export CSV
            </button>
          </div>
        </div>
        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#9a909e]">
            {loading ? "Loading performance data…" : "No published releases with provider statistics yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11.5px]">
              <thead className="border-b border-white/[0.09] bg-black/25 text-[10.5px] font-semibold uppercase tracking-wide text-[#b3aab6]">
                <tr>
                  <th className="px-4 py-2.5">Release</th>
                  <th className="px-3 py-2.5">Platform</th>
                  <th className="px-3 py-2.5">Views</th>
                  <th className="px-3 py-2.5">Likes</th>
                  <th className="px-3 py-2.5">Comments</th>
                  <th className="px-4 py-2.5 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {items.map((item) => (
                  <tr key={item.jobId}>
                    <td className="px-4 py-2.5 font-medium text-[#f5f5f7]">{item.title}</td>
                    <td className="px-3 py-2.5 font-mono uppercase text-[#a1a1aa]">{item.platform}</td>
                    <td className="px-3 py-2.5 font-mono text-[#f5f5f7]">{item.views !== null ? item.views.toLocaleString() : "Unavailable"}</td>
                    <td className="px-3 py-2.5 font-mono text-[#f5f5f7]">{item.likes !== null ? item.likes.toLocaleString() : "Unavailable"}</td>
                    <td className="px-3 py-2.5 font-mono text-[#f5f5f7]">{item.comments !== null ? item.comments.toLocaleString() : "Unavailable"}</td>
                    <td className="px-4 py-2.5 text-right">
                      {item.publishedUrl && (
                        <a href={item.publishedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#a1a1aa] hover:text-white">
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
