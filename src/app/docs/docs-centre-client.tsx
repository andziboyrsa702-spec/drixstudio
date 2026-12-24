"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, BookOpen, CheckCircle2, RefreshCw, Search, ShieldAlert } from "lucide-react";
import {
  DOCS_VERSION,
  RELEASE_NOTES,
  searchDocumentation,
  type CapabilityStatus,
} from "@/lib/docs-registry";

type DocsTab = "manual" | "capabilities" | "troubleshooting" | "releases" | "status";

type HealthSnapshot = {
  status: "ok" | "degraded";
  checkedAt: string;
  dbLatencyMs: number | null;
  checks: Array<{ id: string; label: string; healthy: boolean; detail: string }>;
};

type IncidentRow = {
  id: string;
  title: string;
  severity: string;
  status: string;
  summary: string;
  started_at: string;
  resolved_at: string | null;
};

const STATUS_STYLE: Record<CapabilityStatus, string> = {
  "Available and verified": "border-[#30d158]/35 bg-[rgba(18,18,24,0.58)] text-[#30d158]",
  "Available with limitations": "border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] text-[#ffd60a]",
  "Requires external configuration": "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]",
  "Under development": "border-white/[0.11] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]",
  "Unavailable": "border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] text-[#ff453a]",
};

export function DocsCentreClient() {
  const [tab, setTab] = useState<DocsTab>("manual");
  const [query, setQuery] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<"all" | "user" | "engineering" | "operations">("all");
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [incidents, setIncidents] = useState<IncidentRow[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const filtered = useMemo(() => searchDocumentation(query), [query]);
  const visibleSections = useMemo(
    () => filtered.sections.filter(s => audienceFilter === "all" || s.audience === audienceFilter),
    [filtered.sections, audienceFilter]
  );

  async function refreshStatus() {
    setLoadingStatus(true);
    try {
      const [hRes, sRes] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/status", { cache: "no-store" }),
      ]);
      if (hRes.ok) setHealth(await hRes.json());
      if (sRes.ok) {
        const sData = await sRes.json();
        setIncidents(Array.isArray(sData.incidents) ? sData.incidents : []);
      }
    } finally {
      setLoadingStatus(false);
    }
  }

  useEffect(() => {
    if (tab === "status") void refreshStatus();
  }, [tab]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#ff453a]" />
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#71717a]">Version {DOCS_VERSION}</span>
          </div>
          <p className="mt-1 text-[12.5px] text-[#a1a1aa]">Feature-level documentation, honest capability register, troubleshooting base and live system health.</p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#71717a]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search docs, features or errors…"
            className="h-9 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] pl-8 pr-3 text-[12.5px] text-white focus:border-white/[0.16] focus:outline-none"
          />
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1">
        {([
          ["manual", `Documentation (${visibleSections.length})`],
          ["capabilities", `Capability Register (${filtered.capabilities.length})`],
          ["troubleshooting", `Troubleshooting (${filtered.troubleshooting.length})`],
          ["releases", `Release Notes (${RELEASE_NOTES.length})`],
          ["status", "System Status"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 rounded px-3 py-1.5 text-[12px] font-medium cursor-pointer ${tab === id ? "bg-[rgba(18,18,24,0.58)] text-white" : "text-[#a1a1aa] hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* MANUAL (24 SECTIONS) */}
      {tab === "manual" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(["all", "user", "engineering", "operations"] as const).map(aud => (
              <button
                key={aud}
                type="button"
                onClick={() => setAudienceFilter(aud)}
                className={`rounded border px-2.5 py-1 capitalize cursor-pointer ${audienceFilter === aud ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]"}`}
              >
                {aud === "all" ? "All Audiences" : aud}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {visibleSections.map(sec => (
              <article key={sec.id} className="space-y-2.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] text-[#71717a]">Section {sec.number} · {sec.audience.toUpperCase()}</div>
                    <h3 className="text-[14px] font-semibold text-[#f5f5f7]">{sec.title}</h3>
                  </div>
                  <Link href={sec.route} className="shrink-0 rounded border border-white/[0.08] px-2 py-0.5 font-mono text-[10px] text-[#a1a1aa] hover:text-white">{sec.route}</Link>
                </div>
                <p className="text-[12px] text-[#f5f5f7]">{sec.purpose}</p>
                <div className="space-y-1 border-t border-white/[0.08] pt-2 text-[11.5px] text-[#a1a1aa]">
                  <div><strong className="text-[#f5f5f7]">How to use:</strong> {sec.howToUse}</div>
                  <div><strong className="text-[#f5f5f7]">Controls:</strong> {sec.controls.join(", ")}</div>
                  <div><strong className="text-[#f5f5f7]">Inputs:</strong> {sec.supportedInputs}</div>
                  <div><strong className="text-[#f5f5f7]">Permissions:</strong> {sec.permissions}</div>
                  <div><strong className="text-[#f5f5f7]">Limitations:</strong> {sec.limitations}</div>
                  <div><strong className="text-[#f5f5f7]">Recovery:</strong> {sec.recovery}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* CAPABILITY REGISTER */}
      {tab === "capabilities" && (
        <section className="overflow-x-auto rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Module</th>
                <th className="px-4 py-2.5 font-medium">Feature</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.capabilities.map(cap => (
                <tr key={cap.id}>
                  <td className="px-4 py-2.5 font-medium text-[#f5f5f7]">{cap.module}</td>
                  <td className="px-4 py-2.5 text-[#f5f5f7]">{cap.feature}</td>
                  <td className="px-4 py-2.5"><span className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] ${STATUS_STYLE[cap.status]}`}>{cap.status}</span></td>
                  <td className="px-4 py-2.5 text-[#a1a1aa]">{cap.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* TROUBLESHOOTING (26 ARTICLES) */}
      {tab === "troubleshooting" && (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.troubleshooting.map(art => (
            <article key={art.id} className="space-y-1.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 text-[11.5px]">
              <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#f5f5f7]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#ff453a]" /> {art.topic}
              </h3>
              <div className="text-[#a1a1aa]"><strong className="text-[#f5f5f7]">Symptoms:</strong> {art.symptoms}</div>
              <div className="text-[#a1a1aa]"><strong className="text-[#f5f5f7]">Causes:</strong> {art.causes}</div>
              <div className="text-[#a1a1aa]"><strong className="text-[#f5f5f7]">Diagnostics:</strong> {art.diagnostics}</div>
              <div className="text-[#a1a1aa]"><strong className="text-[#f5f5f7]">Safe fix:</strong> {art.safeFix}</div>
              <div className="text-[#a1a1aa]"><strong className="text-[#f5f5f7]">Recovery:</strong> {art.recovery}</div>
              <div className="text-[#71717a]"><strong className="text-[#f5f5f7]">Escalate when:</strong> {art.escalateWhen}</div>
            </article>
          ))}
        </div>
      )}

      {/* RELEASE NOTES */}
      {tab === "releases" && (
        <div className="space-y-3">
          {RELEASE_NOTES.map(rel => (
            <article key={rel.version} className="space-y-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[14.5px] font-semibold text-[#f5f5f7]">{rel.title}</h3>
                <span className="font-mono text-[10.5px] text-[#71717a]">{rel.version} · {rel.date} · {rel.commit}</span>
              </div>
              <ul className="space-y-1 text-[12px] text-[#a1a1aa]">
                {rel.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {/* SYSTEM STATUS */}
      {tab === "status" && (
        <div className="space-y-3">
          <section className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#f5f5f7]" />
                <span className="text-[14px] font-semibold text-[#f5f5f7]">
                  {health ? (health.status === "ok" ? "Operational (Verified Check)" : "Degraded Service") : "Status not yet checked"}
                </span>
              </div>
              <button type="button" onClick={() => void refreshStatus()} className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.08] px-3 text-[12px] text-white cursor-pointer">
                <RefreshCw className={`h-3.5 w-3.5 ${loadingStatus ? "animate-spin" : ""}`} /> Check Now
              </button>
            </div>
            {health && (
              <div className="mt-4 divide-y divide-white/[0.08] rounded border border-white/[0.08]">
                {health.checks.map(c => (
                  <div key={c.id} className="flex items-center justify-between px-4 py-2.5 text-[12px]">
                    <div>
                      <div className="font-medium text-[#f5f5f7]">{c.label}</div>
                      <div className="text-[11px] text-[#71717a]">{c.detail}</div>
                    </div>
                    <span className={`font-mono text-[10px] uppercase ${c.healthy ? "text-[#30d158]" : "text-[#ffd60a]"}`}>{c.healthy ? "Healthy" : "Check"}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
            <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Recorded Incidents</h3>
            {incidents.length === 0 ? (
              <p className="mt-2 text-[12px] text-[#71717a]">No active or recent service incidents.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {incidents.map(inc => (
                  <div key={inc.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 text-[12px]">
                    <div className="flex justify-between font-medium text-white"><span>{inc.title}</span><span className="font-mono text-[10px] uppercase">{inc.status}</span></div>
                    <p className="mt-1 text-[#a1a1aa]">{inc.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
