"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  CreditCard,
  FileText,
  Film,
  Folder,
  HardDrive,
  Home,
  LayoutTemplate,
  Mic2,
  Palette,
  Plus,
  Presentation,
  Radio,
  Scissors,
  Search,
  Send,
  Settings,
  Upload,
  Users,
  Video
} from "lucide-react";

type CommandItem = {
  id: string;
  label: string;
  section: "Actions" | "Workspace" | "Studios" | "Production" | "Management";
  href: string;
  keywords: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
};

const COMMANDS: CommandItem[] = [
  { id: "new-project", label: "Create New Project", section: "Actions", href: "/projects?new=1", keywords: "new create project video podcast", shortcut: "N", icon: Plus },
  { id: "import-media", label: "Import Media Files", section: "Actions", href: "/media", keywords: "upload import footage audio video", icon: Upload },
  { id: "overview", label: "Overview Workspace", section: "Workspace", href: "/", keywords: "home dashboard overview", icon: Home },
  { id: "projects", label: "Projects Manager", section: "Workspace", href: "/projects", keywords: "projects list grid archive", icon: Folder },
  { id: "media", label: "Media Library", section: "Workspace", href: "/media", keywords: "media assets files storage", icon: HardDrive },
  { id: "editor", label: "Video Editor", section: "Studios", href: "/editor", keywords: "video edit timeline color grade cut", icon: Film },
  { id: "audio", label: "Audio Engineering Studio (DAW)", section: "Studios", href: "/audio", keywords: "audio daw eq autotune reverb delay mix master", icon: AudioLines },
  { id: "podcast", label: "Podcast Studio", section: "Studios", href: "/podcast", keywords: "podcast multicam speaker switch", icon: Mic2 },
  { id: "live", label: "Live Broadcast Studio", section: "Studios", href: "/live", keywords: "live camera vdo ninja rtsp ndi stream switch", icon: Radio },
  { id: "shorts", label: "Shorts Factory", section: "Studios", href: "/shorts", keywords: "shorts reels tiktok 9:16 vertical", icon: Scissors },
  { id: "brand", label: "Brand Library", section: "Production", href: "/brand", keywords: "brand logo watermark palette lower third", icon: Palette },
  { id: "templates", label: "Design Studio", section: "Production", href: "/templates", keywords: "design templates intros outros presentations elements icons presets", icon: LayoutTemplate },
  { id: "slides", label: "Slides & Presentations (.PPTX)", section: "Production", href: "/slides", keywords: "slides powerpoint pptx deck presentation pitch keynote", icon: Presentation },
  { id: "videos", label: "Video Intros & Outros", section: "Production", href: "/videos", keywords: "video intro outro sound audio animation export", icon: Video },
  { id: "publishing", label: "Publishing & Delivery", section: "Production", href: "/publishing", keywords: "publish youtube tiktok instagram export", icon: Send },
  { id: "team", label: "Team Workspace", section: "Management", href: "/team", keywords: "team members roles invite", icon: Users },
  { id: "settings", label: "Account & Studio Settings", section: "Management", href: "/settings", keywords: "profile password preferences settings", icon: Settings },
  { id: "billing", label: "Billing & Usage", section: "Management", href: "/billing", keywords: "billing plan storage usage", icon: CreditCard },
  { id: "legal", label: "Terms & Privacy Policies", section: "Management", href: "/legal/terms", keywords: "legal terms privacy cookies", icon: FileText }
];

export function CommandPalette({
  open,
  onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      c =>
        c.label.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        c.keywords.includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIdx(0);
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx(i => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx(i => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[selectedIdx]) {
        e.preventDefault();
        const target = filtered[selectedIdx];
        onClose();
        router.push(target.href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, selectedIdx, onClose, router]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-panel w-full max-w-[560px] overflow-hidden rounded-lg border border-[#353d4d] shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-2.5 border-b border-[#2a303c] px-4 py-3">
          <Search className="h-4 w-4 text-[#60a5fa]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Jump to studio, project action, or setting…"
            className="flex-1 bg-transparent text-[13.5px] text-white placeholder:text-[#666666] focus:outline-none"
          />
          <kbd className="rounded border border-[#2e2e2e] bg-[#181818] px-1.5 py-0.5 font-mono text-[10px] text-[#888888]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-[#787878]">
              No matching commands for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    onClose();
                    router.push(item.href);
                  }}
                  className={`flex w-full items-center justify-between rounded-[5px] px-3 py-2 text-left transition-colors cursor-pointer ${
                    active ? "bg-[#253145] text-white" : "text-[#98a2b3] hover:bg-[#222731]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? "text-[#60a5fa]" : "text-[#717c8f]"}`} />
                    <span className="text-[13px] font-medium">{item.label}</span>
                  </span>
                  <span className="text-[11px] text-[#6e6e6e]">{item.section}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#222222] bg-[#0f0f0f] px-4 py-2 font-mono text-[10px] text-[#707070]">
          <span>↑↓ Navigate · ↵ Open</span>
          <span>DRIX STUDIO Command Palette</span>
        </div>
      </div>
    </div>
  );
}
