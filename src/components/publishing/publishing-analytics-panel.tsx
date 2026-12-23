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
          <div key={label} className="rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-4">
            <div className="font-mono text-[10px] uppercase text-[#6e6e6e]">{label}</div>
            <div className="mt-1 text-2xl font-semibold text-[#f4f4f4]">{val}</div>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-[#1d1d1d] bg-[#0e0e0e]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d1d1d] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f4f4f4]">
            <BarChart3 className="h-4 w-4" /> Performance Report (Verified Provider Data Only)
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2d2d2d] bg-[#161616] px-2.5 text-[10px] text-[#d4d4d4] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex h-7 items-center gap-1 rounded bg-[#c91522] px-2.5 text-[10px] font-medium text-white cursor-pointer"
            >
              <Download className="h-3 w-3" /> Export CSV
            </button>
          </div>
        </div>
        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6e6e6e]">
            {loading ? "Loading performance data…" : "No published releases with provider statistics yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-[#1d1d1d] bg-[#070707] font-mono text-[9.5px] uppercase text-[#6e6e6e]">
                <tr>
                  <th className="px-4 py-2.5">Release</th>
                  <th className="px-3 py-2.5">Platform</th>
                  <th className="px-3 py-2.5">Views</th>
                  <th className="px-3 py-2.5">Likes</th>
                  <th className="px-3 py-2.5">Comments</th>
                  <th className="px-4 py-2.5 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {items.map((item) => (
                  <tr key={item.jobId}>
                    <td className="px-4 py-2.5 font-medium text-[#f4f4f4]">{item.title}</td>
                    <td className="px-3 py-2.5 font-mono uppercase text-[#a3a3a3]">{item.platform}</td>
                    <td className="px-3 py-2.5 font-mono text-[#d4d4d4]">{item.views !== null ? item.views.toLocaleString() : "Unavailable"}</td>
                    <td className="px-3 py-2.5 font-mono text-[#d4d4d4]">{item.likes !== null ? item.likes.toLocaleString() : "Unavailable"}</td>
                    <td className="px-3 py-2.5 font-mono text-[#d4d4d4]">{item.comments !== null ? item.comments.toLocaleString() : "Unavailable"}</td>
                    <td className="px-4 py-2.5 text-right">
                      {item.publishedUrl && (
                        <a href={item.publishedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#a3a3a3] hover:text-white">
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
