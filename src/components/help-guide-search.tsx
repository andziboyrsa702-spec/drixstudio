"use client";

import { useMemo, useState } from "react";

type GuideSection = { id: string; title: string; body: string[] };

export function HelpGuideSearch({ sections }: { sections: GuideSection[] }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sections;
    return sections.filter(section => `${section.title} ${section.body.join(" ")}`.toLowerCase().includes(needle));
  }, [query, sections]);

  return (
    <nav aria-label="Guide contents" className="rounded-lg border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Search the user guide</h3>
        <span className="text-xs text-[#a1a1aa]">{matches.length} of {sections.length} chapters</span>
      </div>
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search editing, audio, RTMP, updates, shortcuts…" aria-label="Search help topics" className="mt-3 w-full rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#71717a] focus:border-[#ff3746]/45" />
      <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map(section => <a key={section.id} href={`#${section.id}`} className="text-sm text-[#a1a1aa] hover:text-white">{section.title}</a>)}
        {!matches.length ? <p className="text-sm text-[#a1a1aa]">No matching chapter. Try a different word or phrase.</p> : null}
      </div>
    </nav>
  );
}
