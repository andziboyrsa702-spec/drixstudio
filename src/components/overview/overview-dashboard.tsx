"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  Film,
  FolderOpen,
  HardDrive,
  HelpCircle,
  Play,
  Plus,
  Search,
  Star,
  Upload,
  X,
  XCircle
} from "lucide-react";
import { formatBytes, formatRelativeDate } from "@/lib/timecode";
import { PROJECT_TYPE_LABELS, type ProjectType } from "@/lib/types";

export type OverviewProjectItem = {
  id: string;
  name: string;
  type: ProjectType;
  aspectRatio: string;
  resolution: string;
  fps: number;
  status: string;
  updatedAt: string;
  createdAt: string;
  mediaCount: number;
};

export type OverviewRenderJobItem = {
  id: string;
  projectId: string;
  projectName: string;
  status: string;
  progress: number;
  outputSizeBytes: number | null;
  createdAt: string;
  downloadUrl: string | null;
};

export type OverviewMediaAssetItem = {
  id: string;
  projectId: string;
  mediaType: string;
  sizeBytes: number;
  createdAt: string;
};

const PALETTES: Array<[string, string, string]> = [
  ["#ff5468", "#6d0a1e", "#14060a"],
  ["#ff8a4c", "#8e1430", "#12060c"],
  ["#d94fd5", "#4a1259", "#10060f"],
  ["#ff3d6e", "#2b1a5e", "#0b0710"],
  ["#ffb36b", "#a01c2c", "#150708"],
  ["#ff6f91", "#5c0f3d", "#0f060b"]
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function ProjectArtCover({
  project,
  index,
  showTitle = true
}: {
  project: OverviewProjectItem;
  index: number;
  showTitle?: boolean;
}) {
  const v = (index + hashString(project.id)) % 6;
  const pal = PALETTES[v];
  const uid = `ov-${project.id.slice(0, 8)}-${showTitle ? "a" : "b"}`;

  return (
    <svg viewBox="0 0 320 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
      <defs>
        <radialGradient id={`${uid}-bg`} cx=".75" cy=".15" r="1.1">
          <stop stopColor={pal[0]} />
          <stop offset=".45" stopColor={pal[1]} />
          <stop offset="1" stopColor={pal[2]} />
        </radialGradient>
        <linearGradient id={`${uid}-s`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor={pal[0]} stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect width="320" height="172" fill={`url(#${uid}-bg)`} />
      {v === 0 && (
        <>
          <g fill="none" stroke="#fff">
            {[34, 62, 92, 126].map((r, i) => (
              <circle key={r} cx="248" cy="52" r={r} opacity={0.4 - i * 0.08} />
            ))}
          </g>
          <circle cx="248" cy="52" r="20" fill={`url(#${uid}-s)`} />
        </>
      )}
      {v === 1 && (
        <>
          <circle cx="230" cy="112" r="62" fill={`url(#${uid}-s)`} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x="0" y={116 + i * 11} width="320" height={3 + i} fill={pal[2]} opacity=".85" />
          ))}
        </>
      )}
      {v === 2 && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <polygon
              key={i}
              points={`${150 + i * 38},-10 ${176 + i * 38},-10 ${96 + i * 38},190 ${70 + i * 38},190`}
              fill="#fff"
              opacity={0.17 - i * 0.025}
            />
          ))}
        </>
      )}
      {v === 3 && (
        <g fill="none" stroke="#fff" strokeWidth="1.2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path
              key={i}
              d={`M0 ${70 + i * 9} C70 ${20 + i * 14} 140 ${160 - i * 6} 210 ${80 + i * 7} S300 ${40 + i * 11} 330 ${70 + i * 8}`}
              opacity={0.55 - i * 0.055}
            />
          ))}
        </g>
      )}
      {v === 4 && (
        <>
          <g stroke="#fff" opacity=".22">
            {Array.from({ length: 17 }, (_, i) => (
              <path key={`d-${i}`} d={`M160 72L${-240 + i * 50} 190`} />
            ))}
            {[80, 90, 104, 124, 152].map((y) => (
              <path key={`h-${y}`} d={`M0 ${y}H320`} />
            ))}
          </g>
          <circle cx="160" cy="66" r="34" fill={`url(#${uid}-s)`} />
        </>
      )}
      {v === 5 && (
        <g transform="translate(236 70) rotate(24)">
          <rect x="-52" y="-52" width="104" height="104" rx="26" fill={`url(#${uid}-s)`} opacity=".9" />
          <rect x="-22" y="-78" width="104" height="104" rx="26" fill="#ffffff1c" stroke="#ffffff66" />
        </g>
      )}
      {showTitle && (
        <>
          <text
            x="18"
            y="96"
            fill="#fff"
            fontFamily="Inter, -apple-system, sans-serif"
            fontWeight="800"
            letterSpacing="-0.8"
            fontSize={project.name.length > 14 ? 19 : 24}
          >
            {project.name.slice(0, 22)}
          </text>
          <text
            x="19"
            y="114"
            fill="rgba(255,255,255,0.68)"
            fontFamily="Inter, -apple-system, sans-serif"
            fontSize="9"
            letterSpacing="2.2"
          >
            {PROJECT_TYPE_LABELS[project.type].toUpperCase()}
          </text>
        </>
      )}
    </svg>
  );
}

const WAVE_PATH = (() => {
  let s = 7;
  let d = "";
  for (let x = 0; x < 300; x += 3) {
    s = (s * 48271) % 2147483647;
    const syl = Math.pow(Math.abs(Math.sin(x * 0.075) * Math.sin(x * 0.021 + 1)), 0.7);
    const h = 2 + syl * 40 * (0.45 + (s / 2147483647) * 0.55);
    d += `M${x} ${(59 - h).toFixed(1)}V${(59 + h).toFixed(1)}`;
  }
  return d;
})();

function StudioVisual({ id }: { id: "video" | "audio" | "live" | "podcast" | "shorts" }) {
  if (id === "video") {
    return (
      <svg viewBox="0 0 150 90" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <g>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect
                x={6 + i * 36}
                y="14"
                width="33"
                height="24"
                rx="4"
                fill={["#8e1430", "#c4122f", "#6d1a44", "#a8233a"][i]}
              />
              <circle cx={16 + i * 36} cy="24" r="5" fill="#ffffff55" />
            </g>
          ))}
          <rect x="6" y="44" width="84" height="11" rx="3" fill="#ff5468" />
          <rect x="93" y="44" width="51" height="11" rx="3" fill="#ffffff2b" />
          <rect x="28" y="59" width="100" height="9" rx="3" fill="#d94fd566" />
          <rect x="6" y="72" width="138" height="8" rx="3" fill="#ffb36b55" />
        </g>
        <g className="drix-ov-sweep">
          <rect x="0" y="8" width="1.2" height="78" fill="#fff" />
          <path d="M-3 6h7l-3.5 6z" fill="#fff" />
        </g>
      </svg>
    );
  }
  if (id === "audio") {
    return (
      <svg viewBox="0 0 300 118" preserveAspectRatio="none" className="h-full w-full">
        <path d={WAVE_PATH} stroke="#ff6b7d" strokeWidth="1.5" fill="none" />
        <g className="drix-ov-sweep" style={{ animationDuration: "5s" }}>
          <rect width="1.8" height="118" fill="#fff" />
        </g>
      </svg>
    );
  }
  if (id === "live") {
    return (
      <svg viewBox="0 0 150 90" className="h-full w-full">
        {[0, 0.85, 1.7].map((delay) => (
          <circle
            key={delay}
            className="drix-ov-pulse"
            style={{ animationDelay: `-${delay}s` }}
            cx="75"
            cy="45"
            r="34"
            fill="none"
            stroke="#ff5468"
            strokeWidth="1.4"
          />
        ))}
        <circle cx="75" cy="45" r="15" fill="#e0203a" />
        <circle cx="75" cy="45" r="6" fill="#fff" />
      </svg>
    );
  }
  if (id === "podcast") {
    return (
      <svg viewBox="0 0 150 90" className="h-full w-full">
        {[
          [8, 0, "#8e143066"],
          [57, 2, "#6d1a4466"],
          [106, 4, "#a8233a66"]
        ].map(([x, delay, fill]) => (
          <g key={String(x)}>
            <rect
              className="drix-ov-angle"
              style={{ animationDelay: `-${delay}s` }}
              x={Number(x)}
              y="18"
              width="36"
              height="54"
              rx="7"
              fill={String(fill)}
              stroke="#ffffff20"
            />
            <circle cx={Number(x) + 18} cy="38" r="8" fill="#ffffffb0" />
            <path d={`M${Number(x) + 5} 68q13-24 26 0z`} fill="#ffffff70" />
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 150 90" className="h-full w-full">
      {[
        { x: 30, y: 16, o: 0.75, w: 28, h: 60, fill: "#6d1a44", main: false, d: 0 },
        { x: 92, y: 16, o: 0.75, w: 28, h: 60, fill: "#8e1430", main: false, d: 1.3 },
        { x: 60, y: 6, o: 1, w: 32, h: 72, fill: "#c4122f", main: true, d: 2.6 }
      ].map((f) => (
        <g key={f.x} className="drix-ov-float" style={{ animationDelay: `-${f.d}s` }} opacity={f.o}>
          <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="7" fill={f.fill} stroke="#ffffff55" />
          <rect x={f.x + 5} y={f.y + (f.main ? 54 : 44)} width={f.main ? 22 : 18} height="3" rx="1.5" fill="#fff" />
          {f.main && <path d={`M${f.x + 12} ${f.y + 24}l12 8-12 8z`} fill="#fff" />}
        </g>
      ))}
    </svg>
  );
}

function StatusRing({
  parts,
  label
}: {
  parts: Array<[number, string]>;
  label: string | number;
}) {
  const C = 2 * Math.PI * 40;
  let off = 0;
  return (
    <div className="relative h-[88px] w-[88px] shrink-0">
      <svg width="88" height="88" viewBox="0 0 92 92" aria-hidden="true">
        <circle cx="46" cy="46" r="40" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="9" />
        {parts
          .filter(([f]) => f > 0)
          .map(([f, color], idx) => {
            const dash = Math.max(0.5, f * C - (f < 1 ? 5 : 0));
            const el = (
              <circle
                key={`${color}-${idx}`}
                cx="46"
                cy="46"
                r="40"
                fill="none"
                stroke={color}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${C}`}
                strokeDashoffset={-off * C}
                transform="rotate(-90 46 46)"
              />
            );
            off += f;
            return el;
          })}
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[22px] font-bold tracking-[-0.03em] text-white">
        {label}
      </b>
    </div>
  );
}

function statusMeta(status: string): { label: string; color: string } {
  const s = status.toLowerCase();
  if (s === "active" || s === "in_progress" || s === "in progress") return { label: "In progress", color: "#ffb340" };
  if (s === "review") return { label: "Review", color: "#6aa9ff" };
  if (s === "published" || s === "completed" || s === "done") return { label: "Published", color: "#34d373" };
  return { label: "Draft", color: "#9a97a1" };
}

export function OverviewDashboard({
  displayName,
  projects,
  projectsErrorMessage,
  assetCount,
  videoCount,
  audioCount,
  imageCount,
  totalStorageBytes,
  storageLimitBytes,
  storagePercent,
  jobs,
  recentAssets = []
}: {
  displayName: string;
  projects: OverviewProjectItem[];
  projectsErrorMessage: string | null;
  assetCount: number;
  videoCount: number;
  audioCount: number;
  imageCount: number;
  totalStorageBytes: number;
  storageLimitBytes: number;
  storagePercent: number;
  jobs: OverviewRenderJobItem[];
  recentAssets?: OverviewMediaAssetItem[];
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<"new" | "name">("new");
  const [view, setView] = useState<"grid" | "list" | "board">("grid");
  const [showAll, setShowAll] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem("drix-pinned-projects");
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [guideOpen, setGuideOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("drix-pinned-projects", JSON.stringify([...next]));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGuideOpen(false);
        setSelectedIds(new Set());
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleCardSpotlight = (e: React.PointerEvent<HTMLElement>, tilt = false) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    if (tilt && e.pointerType === "mouse") {
      el.style.setProperty("--ry", `${(x / Math.max(1, r.width) - 0.5) * 10}deg`);
      el.style.setProperty("--rx", `${(0.5 - y / Math.max(1, r.height)) * 10}deg`);
    }
  };

  const resetCardSpotlight = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.removeProperty("--mx");
    el.style.removeProperty("--my");
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const activeCount = projects.filter((p) => p.status === "active").length;
  const queuedCount = jobs.filter((j) => j.status === "queued" || j.status === "running").length;
  const completedCount = jobs.filter((j) => j.status === "succeeded").length;

  const pipelineCounts = useMemo(() => {
    const out = { Draft: 0, "In progress": 0, Review: 0, Published: 0 };
    for (const p of projects) {
      const m = statusMeta(p.status);
      out[m.label as keyof typeof out] += 1;
    }
    return out;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => (!q || p.name.toLowerCase().includes(q)) && (!typeFilter || p.type === typeFilter))
      .sort((a, b) => {
        const pinDiff = Number(pinnedIds.has(b.id)) - Number(pinnedIds.has(a.id));
        if (pinDiff !== 0) return pinDiff;
        return sortBy === "name"
          ? a.name.localeCompare(b.name, undefined, { numeric: true })
          : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [projects, query, typeFilter, sortBy, pinnedIds]);

  const visibleProjects = showAll ? filteredProjects : filteredProjects.slice(0, 8);
  const fanProjects = projects.slice(0, 3).reverse();

  const studioCards = [
    {
      id: "video" as const,
      href: projects[0] ? `/editor/${projects[0].id}` : "/editor",
      title: "Video Editor",
      sub: "Timeline, Grade & Export",
      meta: (() => {
        const n = projects.filter((p) => p.type === "video" || p.type === "documentary" || p.type === "interview").length;
        return `${n} ${n === 1 ? "project" : "projects"}`;
      })()
    },
    {
      id: "audio" as const,
      href: "/audio",
      title: "Audio Studio",
      sub: "DAW, EQ, Auto-Tune & FX",
      meta: (() => {
        const n = projects.filter((p) => p.type === "audio").length;
        return `${n} ${n === 1 ? "project" : "projects"}`;
      })()
    },
    {
      id: "live" as const,
      href: "/live",
      title: "Live Broadcast",
      sub: "Multi-Cam, IP & Record",
      meta: "Open studio"
    },
    {
      id: "podcast" as const,
      href: "/podcast",
      title: "Podcast Studio",
      sub: "Multi-Angle Switcher",
      meta: (() => {
        const n = projects.filter((p) => p.type === "podcast").length;
        return `${n} ${n === 1 ? "project" : "projects"}`;
      })()
    },
    {
      id: "shorts" as const,
      href: "/shorts",
      title: "Shorts Factory",
      sub: "9:16 Reframe & Export",
      meta: (() => {
        const n = projects.filter((p) => p.type === "social").length;
        return `${n} ${n === 1 ? "project" : "projects"}`;
      })()
    }
  ];

  const weekDays = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      return {
        label: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
        day: d.getDate(),
        isToday: i === 0
      };
    });
  }, []);

  const totalForRing = Math.max(1, projects.length);
  const typeEntries = Object.entries(PROJECT_TYPE_LABELS) as Array<[ProjectType, string]>;

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <style>{`
        @keyframes drixOvSweep { to { transform: translateX(150px); } }
        @keyframes drixOvPulse { from { transform: scale(.35); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
        @keyframes drixOvAngle { 0% { stroke: #ff5468; stroke-width: 2; } 33% { stroke: rgba(255,255,255,.16); stroke-width: 1; } }
        @keyframes drixOvFloat { to { transform: translateY(-6px); } }
        @keyframes drixOvIn { from { opacity: 0; transform: translateY(18px); } }
        .drix-ov-sweep { animation: drixOvSweep 6s linear infinite; }
        .drix-ov-pulse { transform-origin: center; transform-box: fill-box; animation: drixOvPulse 2.6s ease-out infinite; }
        .drix-ov-angle { animation: drixOvAngle 6s steps(1) infinite; }
        .drix-ov-float { animation: drixOvFloat 4s ease-in-out infinite alternate; }
        .drix-ov-in { animation: drixOvIn .65s cubic-bezier(.2,.8,.2,1) backwards; }
        .drix-ov-gl { position: relative; }
        .drix-ov-gl::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: radial-gradient(380px circle at var(--mx, -500px) var(--my, -500px), rgba(255,255,255,0.11), transparent 60%); }
        .drix-ov-tilt { transform: perspective(800px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .3s, border-color .3s; }
        .drix-ov-tilt:hover { transform: perspective(800px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(-6px); }
        @media (prefers-reduced-motion: reduce) {
          .drix-ov-sweep, .drix-ov-pulse, .drix-ov-angle, .drix-ov-float, .drix-ov-in { animation: none !important; }
        }
      `}</style>

      {/* Hero Bento: Glass Welcome + 3D Fanned Cards | Storage & Pipeline Rings */}
      <section className="grid gap-3.5 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div
          onPointerMove={(e) => handleCardSpotlight(e, false)}
          onPointerLeave={resetCardSpotlight}
          className="drix-ov-gl drix-ov-in relative flex min-h-[290px] items-center overflow-hidden rounded-[26px] border border-white/[0.10] bg-gradient-to-br from-white/[0.10] via-white/[0.03] to-white/[0.02] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.20),0_24px_50px_-18px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#c4122f]/35 blur-[70px]" />
          <div className="relative z-10 max-w-full lg:max-w-[54%]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.08] px-3 py-1 text-[11.5px] font-medium text-white">
              <i className="h-[7px] w-[7px] rounded-full bg-[#34d373] shadow-[0_0_10px_#34d373]" />
              DRIX STUDIO Workspace
            </span>
            <h1 className="mt-3.5 bg-gradient-to-b from-white via-white to-[#ffc2ca] bg-clip-text text-[clamp(28px,3.2vw,44px)] font-bold leading-[1.06] tracking-[-0.035em] text-transparent">
              {greeting}, {displayName}
            </h1>
            <p className="mt-2.5 text-[13px] text-[#b3aab6]">
              {activeCount > 0 || queuedCount > 0
                ? `${activeCount} active project${activeCount === 1 ? "" : "s"} · ${queuedCount} render${queuedCount === 1 ? "" : "s"} in queue.`
                : "Jump straight into a studio module or resume one of your recent productions."}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/projects?new=1"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#ff8090]/60 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-5 text-[12.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_28px_-4px_rgba(224,32,58,0.65)] transition hover:brightness-110"
              >
                <Plus className="h-4 w-4" /> New production
              </Link>
              <Link
                href="/templates"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-5 text-[12.5px] font-medium text-[#fbf9fc] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-white/[0.15]"
              >
                Browse templates
              </Link>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-4 text-[12.5px] font-medium text-[#e4dce6] transition hover:bg-white/[0.14] cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Guide
              </button>
            </div>
          </div>

          {/* 3D Fanned Recent Project Cards */}
          {fanProjects.length > 0 && (
            <div className="group/fan absolute inset-y-0 right-0 hidden w-[46%] lg:block [perspective:1100px]">
              {fanProjects.map((p, idx) => {
                const posClass =
                  fanProjects.length === 1
                    ? "translate-x-[-4%] translate-y-[-50%] rotate-y-[-10deg] rotate-[-1deg]"
                    : idx === 0
                      ? "translate-x-[-22%] translate-y-[-66%] rotate-[-7deg] scale-[0.82] group-hover/fan:translate-x-[-30%] group-hover/fan:translate-y-[-80%] group-hover/fan:rotate-[-9deg]"
                      : idx === 1
                        ? "translate-x-[22%] translate-y-[-30%] rotate-[6deg] scale-[0.82] group-hover/fan:translate-x-[28%] group-hover/fan:translate-y-[-18%] group-hover/fan:rotate-[9deg]"
                        : "translate-x-[-4%] translate-y-[-50%] rotate-[-1deg] group-hover/fan:scale-[1.06] group-hover/fan:rotate-0";
                return (
                  <Link
                    key={p.id}
                    href={`/editor/${p.id}`}
                    className={`absolute left-[18%] top-1/2 aspect-[16/10] w-[64%] overflow-hidden rounded-[18px] border border-white/25 shadow-[0_30px_60px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-500 ${posClass}`}
                  >
                    <ProjectArtCover project={p} index={idx} showTitle={idx === fanProjects.length - 1} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Stacked Ring Widgets */}
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-1 xl:grid-rows-2">
          <div className="flex items-center gap-4 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <StatusRing parts={[[Math.min(1, Math.max(0.02, storagePercent / 100)), "#34d373"]]} label={`${storagePercent}%`} />
            <div className="min-w-0">
              <h4 className="text-[14px] font-semibold text-white">Cloud storage</h4>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#b3aab6]">
                {formatBytes(totalStorageBytes)} used
                <br />
                of {formatBytes(storageLimitBytes)} limit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
            <StatusRing
              parts={[
                [pipelineCounts.Draft / totalForRing, "#9a97a1"],
                [pipelineCounts["In progress"] / totalForRing, "#ffb340"],
                [pipelineCounts.Review / totalForRing, "#6aa9ff"],
                [pipelineCounts.Published / totalForRing, "#34d373"]
              ]}
              label={projects.length}
            />
            <div className="min-w-0 flex-1">
              <h4 className="mb-1 text-[14px] font-semibold text-white">Pipeline</h4>
              {[
                ["Draft", "#9a97a1", pipelineCounts.Draft],
                ["In progress", "#ffb340", pipelineCounts["In progress"]],
                ["Review", "#6aa9ff", pipelineCounts.Review],
                ["Published", "#34d373", pipelineCounts.Published]
              ].map(([lbl, col, count]) => (
                <div key={String(lbl)} className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#b3aab6]">
                  <i className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: String(col) }} />
                  <span>{lbl}</span>
                  <b className="ml-auto text-white">{count}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7-Day Studio Strip */}
      <section className="grid grid-cols-7 gap-2 overflow-x-auto rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-white/[0.02] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
        {weekDays.map((d) => (
          <Link
            key={d.label}
            href="/projects?new=1"
            className={`min-h-[68px] min-w-[78px] rounded-[16px] border px-3 py-2 transition ${
              d.isToday
                ? "border-[#ff5468]/45 bg-gradient-to-br from-[#ff5468]/30 to-[#c4122f]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                : "border-transparent hover:bg-white/[0.05]"
            }`}
          >
            <small className="text-[11px] text-[#b3aab6]">{d.label}</small>
            <b className="block text-[20px] font-semibold tracking-[-0.02em] text-white">{d.day}</b>
            {d.isToday && projects.length > 0 && (
              <div className="mt-1 truncate rounded-[6px] bg-white/[0.14] px-1.5 py-0.5 text-[9.5px] text-white">
                {projects[0].name}
              </div>
            )}
          </Link>
        ))}
      </section>

      {/* 5 Animated Studios Showcase */}
      <section>
        <div className="mb-3 flex items-baseline justify-between px-1">
          <h2 className="text-[20px] font-bold tracking-[-0.025em] text-white">Studios</h2>
          <span className="text-[12px] text-[#b3aab6]">Jump straight in</span>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {studioCards.map((mod, idx) => (
            <Link
              key={mod.id}
              href={mod.href}
              onPointerMove={(e) => handleCardSpotlight(e, true)}
              onPointerLeave={resetCardSpotlight}
              style={{ animationDelay: `${0.08 + idx * 0.06}s` }}
              className="drix-ov-gl drix-ov-tilt drix-ov-in group flex flex-col overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_44px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl hover:border-[#ff5468]/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_28px_50px_-18px_rgba(224,32,58,0.5)]"
            >
              <div className="m-[7px] h-[112px] overflow-hidden rounded-[18px] border border-white/[0.08] bg-black/40">
                <StudioVisual id={mod.id} />
              </div>
              <div className="flex flex-col gap-0.5 px-4 pb-4 pt-1.5">
                <b className="text-[14.5px] font-semibold tracking-[-0.01em] text-white">{mod.title}</b>
                <span className="text-[11.5px] text-[#b3aab6]">{mod.sub}</span>
                <em className="mt-1.5 text-[11px] not-italic text-[#ff98a4]">
                  {mod.meta}
                </em>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4 Glass Stat Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Link href="/projects" className="relative overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition hover:border-white/25">
          <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-[12px] border border-[#ff5468]/35 bg-gradient-to-br from-[#ff5468]/35 to-[#c4122f]/15 text-white">
            <FolderOpen className="h-4 w-4" />
          </span>
          <div className="text-[12px] text-[#b3aab6]">Projects</div>
          <div className="mt-1 flex items-baseline gap-2">
            <b className="text-[32px] font-bold tracking-[-0.04em] text-white">{projects.length}</b>
            <span className="text-[12px] text-[#b3aab6]">{activeCount} active</span>
          </div>
          <div className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-black/40">
            <i style={{ width: `${(pipelineCounts.Draft / totalForRing) * 100}%`, background: "#9a97a1" }} />
            <i style={{ width: `${(pipelineCounts["In progress"] / totalForRing) * 100}%`, background: "#ffb340" }} />
            <i style={{ width: `${(pipelineCounts.Review / totalForRing) * 100}%`, background: "#6aa9ff" }} />
            <i style={{ width: `${(pipelineCounts.Published / totalForRing) * 100}%`, background: "#34d373" }} />
          </div>
        </Link>

        <Link href="/media" className="relative overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition hover:border-white/25">
          <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-[12px] border border-[#ff5468]/35 bg-gradient-to-br from-[#ff5468]/35 to-[#c4122f]/15 text-white">
            <Film className="h-4 w-4" />
          </span>
          <div className="text-[12px] text-[#b3aab6]">Media assets</div>
          <div className="mt-1 flex items-baseline gap-2">
            <b className="text-[32px] font-bold tracking-[-0.04em] text-white">{assetCount}</b>
            <span className="text-[12px] text-[#b3aab6]">private files</span>
          </div>
          <div className="mt-2.5 text-[11px] text-[#b3aab6]">
            {videoCount} video · {audioCount} audio · {imageCount} image
          </div>
        </Link>

        <Link href="/publishing" className="relative overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition hover:border-white/25">
          <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-[12px] border border-[#ff5468]/35 bg-gradient-to-br from-[#ff5468]/35 to-[#c4122f]/15 text-white">
            <Play className="h-4 w-4" />
          </span>
          <div className="text-[12px] text-[#b3aab6]">Render queue</div>
          <div className="mt-1 flex items-baseline gap-2">
            <b className="text-[32px] font-bold tracking-[-0.04em] text-white">{queuedCount}</b>
            <span className="text-[12px] text-[#b3aab6]">{completedCount} exported</span>
          </div>
        </Link>

        <Link href="/media" className="relative overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-4.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition hover:border-white/25">
          <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-[12px] border border-[#ff5468]/35 bg-gradient-to-br from-[#ff5468]/35 to-[#c4122f]/15 text-white">
            <HardDrive className="h-4 w-4" />
          </span>
          <div className="text-[12px] text-[#b3aab6]">Cloud storage</div>
          <div className="mt-1 flex items-baseline gap-2">
            <b className="text-[28px] font-bold tracking-[-0.04em] text-white">{formatBytes(totalStorageBytes)}</b>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-black/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d5192e] via-[#ffb340] to-[#6aa9ff]"
              style={{ width: `${Math.max(3, storagePercent)}%` }}
            />
          </div>
        </Link>
      </section>

      {/* Recent Projects Toolbar + Grid/List View */}
      <section>
        <div className="mb-3.5 flex flex-wrap items-center gap-2.5 px-1">
          <h2 className="mr-auto text-[20px] font-bold tracking-[-0.025em] text-white">Recent projects</h2>
          <div className="flex h-9 items-center gap-2 rounded-[12px] border border-white/[0.10] bg-black/35 px-3">
            <Search className="h-3.5 w-3.5 text-[#b3aab6]" />
            <input
              ref={searchInputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects  /"
              className="w-[155px] bg-transparent text-[12px] text-white outline-none placeholder:text-[#b3aab6]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-[12px] border border-white/[0.10] bg-black/35 px-3 text-[12px] text-white outline-none [color-scheme:dark]"
          >
            <option value="">All types</option>
            {typeEntries.map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "new" | "name")}
            className="h-9 rounded-[12px] border border-white/[0.10] bg-black/35 px-3 text-[12px] text-white outline-none [color-scheme:dark]"
          >
            <option value="new">Newest</option>
            <option value="name">Name A–Z</option>
          </select>
          <div className="flex rounded-full border border-white/[0.10] bg-black/35 p-0.5">
            {(["grid", "list", "board"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-medium capitalize transition cursor-pointer ${
                  view === v ? "bg-white/[0.16] text-white" : "text-[#b3aab6] hover:text-white"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {projectsErrorMessage ? (
          <div className="rounded-[18px] border border-[#ff3746]/45 bg-[rgba(209,26,42,0.12)] p-4 text-[13px] text-[#ff8590]">
            Could not load projects: {projectsErrorMessage}
          </div>
        ) : view === "board" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ["Draft", "#9a97a1"],
              ["In progress", "#ffb340"],
              ["Review", "#6aa9ff"],
              ["Published", "#34d373"]
            ] as const).map(([laneName, laneColor]) => {
              const laneItems = filteredProjects.filter((p) => statusMeta(p.status).label === laneName);
              return (
                <div
                  key={laneName}
                  className="flex min-h-[210px] flex-col gap-2 rounded-[22px] border border-white/[0.10] bg-white/[0.03] p-2.5 backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between px-1.5 py-1 text-[12px] font-semibold" style={{ color: laneColor }}>
                    <span>{laneName}</span>
                    <span className="text-[#b3aab6]">{laneItems.length}</span>
                  </div>
                  {laneItems.map((p) => (
                    <Link
                      key={p.id}
                      href={`/editor/${p.id}`}
                      className="rounded-[14px] border border-white/[0.08] bg-white/[0.05] p-3 transition hover:border-[#ff5468]/50 hover:bg-white/[0.08]"
                    >
                      <div className="truncate text-[12.5px] font-semibold text-white">{p.name}</div>
                      <div className="mt-1 text-[10.5px] text-[#b3aab6]">
                        {PROJECT_TYPE_LABELS[p.type]} · {p.mediaCount} files
                      </div>
                    </Link>
                  ))}
                  {!laneItems.length && (
                    <div className="rounded-[12px] border border-dashed border-white/[0.08] py-6 text-center text-[11px] text-[#8d8490]">
                      No projects
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : visibleProjects.length > 0 ? (
          <div className={view === "list" ? "flex flex-col gap-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}>
            {visibleProjects.map((project, idx) => {
              const sm = statusMeta(project.status);
              const isPinned = pinnedIds.has(project.id);
              const isChecked = selectedIds.has(project.id);
              if (view === "list") {
                return (
                  <article
                    key={project.id}
                    className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-[18px] border border-white/[0.10] bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-1.5"
                  >
                    <Link href={`/editor/${project.id}`} className="block h-[66px] overflow-hidden rounded-[12px]">
                      <ProjectArtCover project={project} index={idx} showTitle={false} />
                    </Link>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-2">
                      <div className="min-w-0">
                        <Link href={`/projects/${project.id}`} className="block truncate text-[13.5px] font-semibold text-white">
                          {project.name}
                        </Link>
                        <div className="text-[11px] text-[#b3aab6]">
                          {PROJECT_TYPE_LABELS[project.type]} · {project.mediaCount} files · {formatRelativeDate(project.updatedAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Link href={`/editor/${project.id}`} className="rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3 py-1 text-[11px] font-semibold text-white">Edit</Link>
                        <Link href={`/audio?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[11px] text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">Audio</Link>
                        <Link href={`/podcast?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[11px] text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">Podcast</Link>
                        <Link href={`/shorts?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[11px] text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">Shorts</Link>
                      </div>
                    </div>
                  </article>
                );
              }
              return (
                <article
                  key={project.id}
                  className={`group overflow-hidden rounded-[24px] border bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-white/[0.02] p-[7px] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_40px_-18px_rgba(0,0,0,0.8)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_30px_50px_-20px_rgba(224,32,58,0.55)] ${
                    isChecked ? "border-[#ff5468] ring-1 ring-[#ff5468]" : "border-white/[0.10] hover:border-[#ff5468]/45"
                  }`}
                >
                  <div className="relative block aspect-[16/9] overflow-hidden rounded-[18px]">
                    <Link href={`/editor/${project.id}`} className="block h-full w-full transition-transform duration-500 group-hover:scale-105">
                      <ProjectArtCover project={project} index={idx} />
                    </Link>
                    <button
                      type="button"
                      aria-label={isChecked ? "Deselect project" : "Select project"}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(project.id);
                      }}
                      className={`absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition cursor-pointer ${
                        isChecked ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isChecked && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      aria-label={isPinned ? "Unpin project" : "Pin project"}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePin(project.id);
                      }}
                      className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full border border-white/25 bg-black/55 backdrop-blur-md transition cursor-pointer ${
                        isPinned ? "text-[#ffcc4d] opacity-100" : "text-white opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-[#ffcc4d]" : ""}`} />
                    </button>
                    <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-semibold text-white">
                      <span className="rounded-full border border-white/20 bg-black/50 px-2.5 py-0.5 backdrop-blur-md">
                        {project.aspectRatio}
                      </span>
                      <span className="rounded-full border border-white/20 bg-black/50 px-2.5 py-0.5 backdrop-blur-md">
                        {project.resolution.toUpperCase()} · {project.fps}p
                      </span>
                    </div>
                  </div>
                  <div className="px-2 pb-1.5 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/projects/${project.id}`} className="truncate text-[13.5px] font-semibold text-white hover:text-[#ffc2ca]">
                        {project.name}
                      </Link>
                      <span
                        className="shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold"
                        style={{ color: sm.color, borderColor: `${sm.color}55` }}
                      >
                        {sm.label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#b3aab6]">
                      <span className="truncate">{PROJECT_TYPE_LABELS[project.type]}</span>
                      <span className="shrink-0">
                        {project.mediaCount} file{project.mediaCount === 1 ? "" : "s"} · {formatRelativeDate(project.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1 border-t border-white/[0.08] pt-2 text-[11px]">
                      <Link
                        href={`/editor/${project.id}`}
                        className="rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-3 py-1 font-semibold text-white hover:brightness-110"
                      >
                        Edit
                      </Link>
                      <Link href={`/audio?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">
                        Audio
                      </Link>
                      <Link href={`/podcast?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">
                        Podcast
                      </Link>
                      <Link href={`/shorts?project=${project.id}`} className="rounded-full px-2.5 py-1 text-[#b3aab6] hover:bg-white/[0.08] hover:text-white">
                        Shorts
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-white/[0.16] bg-white/[0.03] px-6 py-14 text-center">
            <p className="text-[14px] font-semibold text-white">No projects match</p>
            <p className="mt-1 max-w-sm text-[12.5px] text-[#b3aab6]">
              Create a new production or adjust your search filter.
            </p>
            <Link
              href="/projects?new=1"
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-4 text-[12px] font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create project
            </Link>
          </div>
        )}

        {view !== "board" && filteredProjects.length > 8 && !showAll && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded-full border border-white/[0.14] bg-white/[0.06] px-5 py-2 text-[12px] font-medium text-white hover:bg-white/[0.12] cursor-pointer"
            >
              Show all {filteredProjects.length} projects
            </button>
          </div>
        )}
      </section>

      {/* Bottom 2-Column Panel: Render Queue & Recent Activity */}
      <section className="grid gap-3.5 lg:grid-cols-[1.6fr_1fr]">
        <div className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <h3 className="text-[13.5px] font-semibold text-white">Render queue &amp; exports</h3>
            <div className="flex items-center gap-2">
              {projects[0] && (
                <Link
                  href={`/editor/${projects[0].id}`}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.07] px-3 text-[11px] font-medium text-white hover:bg-white/[0.14]"
                >
                  <Play className="h-3 w-3" /> Render preview
                </Link>
              )}
              <Link href="/publishing" className="text-[11.5px] text-[#b3aab6] hover:text-white">
                Publishing →
              </Link>
            </div>
          </div>
          {jobs.length > 0 ? (
            <div className="divide-y divide-white/[0.07]">
              {jobs.map((job) => (
                <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-white">{job.projectName}</div>
                    <div className="text-[11px] text-[#b3aab6]">
                      {formatRelativeDate(job.createdAt)}
                      {job.outputSizeBytes ? ` · ${formatBytes(job.outputSizeBytes)}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {job.status === "succeeded" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#34d373]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </span>
                    ) : job.status === "failed" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#ff5468]">
                        <XCircle className="h-3.5 w-3.5" /> Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-white">
                        <Clock className="h-3.5 w-3.5" /> {job.status} {job.progress}%
                      </span>
                    )}
                    {job.downloadUrl && (
                      <a
                        href={job.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.07] px-3 text-[11px] font-medium text-white hover:bg-white/[0.14]"
                      >
                        <Download className="h-3 w-3" /> MP4
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-[12.5px] text-[#b3aab6]">
              No exports queued yet. Open any project in the Video Editor to render an MP4 master.
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
          <div className="border-b border-white/[0.08] px-5 py-3.5">
            <h3 className="text-[13.5px] font-semibold text-white">Recent activity</h3>
          </div>
          {projects.length > 0 ? (
            <div className="divide-y divide-white/[0.07]">
              {projects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  href={`/editor/${p.id}`}
                  className="flex items-center justify-between gap-2 px-5 py-2.5 transition hover:bg-white/[0.04]"
                >
                  <span className="truncate text-[12px] text-[#f6f2f3]">Updated {p.name}</span>
                  <span className="shrink-0 text-[11px] text-[#b3aab6]">{formatRelativeDate(p.updatedAt)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-[12.5px] text-[#b3aab6]">
              Your recent studio activity appears here.
            </div>
          )}
        </div>
      </section>

      {/* Media Library Glass Card Section */}
      <section className="overflow-hidden rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <h3 className="text-[13.5px] font-semibold text-white">
            Media library <span className="ml-1.5 text-[11.5px] font-normal text-[#b3aab6]">{assetCount} files</span>
          </h3>
          <Link
            href="/media"
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.07] px-3 text-[11px] font-medium text-white hover:bg-white/[0.14]"
          >
            <Upload className="h-3 w-3" /> Import
          </Link>
        </div>
        {recentAssets.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {recentAssets.map((a) => (
              <Link
                key={a.id}
                href="/media"
                className="overflow-hidden rounded-[12px] border border-white/[0.10] bg-black/40 transition hover:border-[#ff5468]/50"
              >
                <div className="grid h-[70px] place-items-center bg-gradient-to-br from-[#2a1219] to-[#120d10] text-[10px] font-semibold uppercase tracking-wider text-[#ff98a4]">
                  {a.mediaType}
                </div>
                <div className="px-2 py-1.5 text-[10.5px] text-[#b3aab6]">
                  {formatBytes(a.sizeBytes)} · {formatRelativeDate(a.createdAt)}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-[12.5px] text-[#b3aab6]">
            No media files yet. Open the Media Library to upload video, audio or images.
          </div>
        )}
      </section>

      {/* Floating Bulk Selection Pill Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.16] bg-[#2a1d23]/95 px-4 py-2 text-[12px] text-white shadow-[0_18px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          <b>{selectedIds.size} selected</b>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set(filteredProjects.map((p) => p.id)))}
            className="rounded-full border border-white/[0.14] bg-white/[0.08] px-3 py-1 text-[11px] hover:bg-white/[0.16] cursor-pointer"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="rounded-full border border-white/[0.14] bg-white/[0.08] px-3 py-1 text-[11px] hover:bg-white/[0.16] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Keyboard & Studio Guide Modal */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-md"
          onClick={() => setGuideOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-[26px] border border-white/[0.14] bg-gradient-to-b from-[#3a2730]/95 to-[#1a1015]/95 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-white">Guide</h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="grid h-7 w-7 place-items-center rounded-full text-[#b3aab6] hover:bg-white/[0.10] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-white/[0.08] text-[12px]">
              {[
                ["/", "Focus project search"],
                ["Esc", "Close dialog or clear selection"],
                ["Star icon", "Pin favorite projects to the top"],
                ["Grid / List / Board", "Switch between card, list, and kanban views"],
                ["Studios dock", "Jump straight into Video, Audio, Live, Podcast, or Shorts"]
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center gap-3 py-2.5">
                  <kbd className="rounded-[6px] border border-white/[0.14] bg-black/40 px-2 py-0.5 font-mono text-[10.5px] text-[#e4dce6]">
                    {key}
                  </kbd>
                  <span className="text-[#d4ccd6]">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4 text-[11.5px] text-[#b3aab6]">
        <span>DRIX STUDIO · Professional Multimedia Production Platform</span>
        <div className="flex items-center gap-4">
          <Link href="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/legal/cookies" className="hover:text-white">Cookies</Link>
          <Link href="/settings" className="hover:text-white">Account Settings</Link>
        </div>
      </footer>
    </div>
  );
}
