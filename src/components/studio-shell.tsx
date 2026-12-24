"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { TrialOfferBanner } from "@/components/trial-offer-banner";
import { StudioOnboardingGuide } from "@/components/studio-onboarding-guide";
import {
  AudioLines,
  CreditCard,
  Film,
  Folder,
  HardDrive,
  Home,
  HelpCircle,
  LayoutTemplate,
  LogOut,
  Menu,
  Mic2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  Radio,
  Scissors,
  Search,
  Send,
  Settings,
  Users,
  Video,
  X
} from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { CommandPalette } from "./command-palette";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
  tierLabel?: "CREATOR" | "PRO" | "STUDIO";
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "WORKSPACE",
    items: [
      { href: "/", label: "Overview", icon: Home },
      { href: "/projects", label: "Projects", icon: Folder },
      { href: "/media", label: "Media Library", icon: HardDrive },
      { href: "/help", label: "Help & User Guide", icon: HelpCircle }
    ]
  },
  {
    title: "STUDIOS",
    items: [
      { href: "/editor", label: "Video Editor", icon: Film, matchPrefix: "/editor" },
      { href: "/audio", label: "Audio Studio", icon: AudioLines },
      { href: "/audio/lab", label: "Sound Design Lab", icon: AudioLines },
      { href: "/podcast", label: "Podcast Studio", icon: Mic2, tierLabel: "CREATOR" },
      { href: "/live", label: "Live Studio", icon: Radio },
      { href: "/shorts", label: "Shorts Factory", icon: Scissors }
    ]
  },
  {
    title: "PRODUCTION",
    items: [
      { href: "/brand", label: "Brand Library", icon: Palette },
      { href: "/templates", label: "Design", icon: LayoutTemplate },
      { href: "/slides", label: "Slides & Decks", icon: Presentation },
      { href: "/videos", label: "Intros & Outros", icon: Video },
      { href: "/publishing", label: "Publishing & Delivery", icon: Send, tierLabel: "CREATOR" }
    ]
  },
  {
    title: "MANAGEMENT",
    items: [
      { href: "/team", label: "Team", icon: Users },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/billing", label: "Billing & Usage", icon: CreditCard }
    ]
  }
];

const SIDEBAR_KEY = "drix_sidebar_collapsed_v1";

export function DrixWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/brand/drix-studio-icon.png"
        alt=""
        width={30}
        height={30}
        draggable={false}
        className="h-[30px] w-[30px] shrink-0 object-contain"
      />
      {!compact && (
        <span className="text-[13px] font-semibold tracking-[0.14em] text-[#f4f4f4]">
          DRIX <span className="font-normal text-[#858585]">STUDIO</span>
        </span>
      )}
    </span>
  );
}

export function StudioShell({
  userEmail,
  displayName,
  sectionTitle,
  sectionSubtitle,
  actions,
  children
}: {
  userEmail: string;
  displayName?: string | null;
  sectionTitle: string;
  sectionSubtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SIDEBAR_KEY) === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(v => !v);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "[" && !e.ctrlKey && !e.metaKey) {
        toggleCollapsed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const initials = (displayName || userEmail || "D")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? "")
    .join("");

  const isActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/";
    if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderSidebar = (isCompact: boolean) => (
    <div className="flex h-full flex-col border-r border-[#1d1d1d] bg-[#070708]">
      <div
        className={`flex h-13 items-center border-b border-[#1d1d1d] ${
          isCompact ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link href="/" className="focus:outline-none" title="DRIX STUDIO Overview">
          <DrixWordmark compact={isCompact} />
        </Link>
        {!isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse sidebar ([)"
            aria-label="Collapse sidebar"
            className="hidden rounded p-1 text-[#7d889b] hover:bg-[#232934] hover:text-white lg:inline-flex cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1.5 text-[#8c96a8] hover:bg-[#232934] hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isCompact && (
        <div className="flex justify-center border-b border-[#20242b] py-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Expand sidebar ([)"
            aria-label="Expand sidebar"
            className="rounded p-1.5 text-[#7d889b] hover:bg-[#232934] hover:text-white cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto py-3 ${isCompact ? "px-2" : "px-2.5"}`}>
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-4 last:mb-0">
            {!isCompact && (
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.09em] text-[#667085]">
                {group.title}
              </div>
            )}
            <nav className="space-y-0.5">
              {group.items.map(item => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex min-h-9 items-center rounded-[5px] transition-colors ${
                      isCompact ? "justify-center p-2" : "gap-2.5 px-2.5 py-[7px]"
                    } text-[14px] font-medium ${
                      active
                        ? "bg-[#2b2428] text-white"
                        : "text-[#98a2b3] hover:bg-[#20252e] hover:text-[#edf1f7]"
                    }`}
                  >
                    {active && !isCompact && (
                      <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-[#ed1c2b]" />
                    )}
                    <Icon
                      className={`h-[15px] w-[15px] shrink-0 ${
                        active ? "text-[#ff3947]" : "text-[#6e788a]"
                      }`}
                    />
                    {!isCompact && (
                      <>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {item.tierLabel && (
                          <span className="shrink-0 rounded border border-[#2c2c30] bg-[#141416] px-1 py-0.5 text-[8.5px] font-semibold tracking-wider text-[#9a9a9a]">
                            {item.tierLabel}
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-[#1d1d1d] bg-[#0a0a0b] p-2.5">
        <div
          className={`flex items-center rounded-[5px] ${
            isCompact ? "justify-center py-1" : "gap-2.5 px-2 py-1.5"
          }`}
        >
          <Link
            href="/settings"
            title={`${displayName || "Producer"} · Account Settings`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border border-[#2d2d2d] bg-[#161618] text-[11px] font-semibold text-[#f4f4f4] hover:border-[#ed1c2b]"
          >
            {initials || "D"}
          </Link>
          {!isCompact && (
            <>
              <Link href="/settings" className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium text-[#f1f5f9]">
                  {displayName || "Producer"}
                </div>
                <div className="truncate text-[11px] text-[#778296]">{userEmail}</div>
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded p-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--hover)] hover:text-white cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#000000] text-[#f4f4f4]">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-150 lg:block ${
          collapsed ? "w-[58px]" : "w-[228px]"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[244px] max-w-[82vw]">{renderSidebar(false)}</aside>
        </div>
      )}

      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-150 ${
          collapsed ? "lg:pl-[58px]" : "lg:pl-[228px]"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-13 shrink-0 items-center justify-between gap-4 border-b border-[#1d1d1d] bg-[#09090a]/95 px-5 backdrop-blur-md sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="studio-keycap rounded p-1.5 text-[#98a2b3] hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-[#f8fafc]">
                {sectionTitle}
              </h1>
              {sectionSubtitle && (
                <p className="hidden truncate text-[11.5px] text-[#848fa3] sm:block">
                  {sectionSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="studio-keycap hidden h-8 items-center gap-1.5 rounded-[5px] px-2.5 text-[12px] text-[#98a2b3] hover:text-white md:inline-flex cursor-pointer"
              title="Open Quick Walkthrough Guide"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="studio-keycap hidden h-8 items-center gap-2 rounded-[5px] px-2.5 text-[12px] text-[#98a2b3] hover:text-white sm:inline-flex cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-[#ff3947]" />
              <span>Command</span>
              <kbd className="rounded border border-[#384152] bg-[#111318] px-1 font-mono text-[10px] text-[#8d98ac]">
                ⌘K
              </kbd>
            </button>
            {actions}
          </div>
        </header>

        <main className="flex-1 px-4 py-4 sm:px-5 sm:py-5">
          <TrialOfferBanner variant="workspace" />
          <StudioOnboardingGuide
            userEmail={userEmail}
            openOverride={guideOpen}
            onCloseOverride={() => setGuideOpen(false)}
          />
          {children}
        </main>

        {/* Pro-App Persistent Bottom Status Bar */}
        <footer className="flex h-7 shrink-0 items-center justify-between border-t border-[#1d1d1d] bg-[#09090a] px-5 text-[11px] text-[#7a7a7a] sm:px-7">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#9aa5b8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              DRIX Studio · Ready
            </span>
            <span className="hidden text-[#6f7b8f] sm:inline">48 kHz</span>
            <span className="hidden text-[#6f7b8f] md:inline">Rec.709</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">Ctrl+K Command · [ Sidebar</span>
            <Link href="/legal/terms" className="hover:text-white">Terms</Link>
            <Link href="/legal/privacy" className="hover:text-white">Privacy</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
