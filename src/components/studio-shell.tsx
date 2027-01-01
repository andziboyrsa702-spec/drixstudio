"use client";
import {clearEditorMediaCache} from "@/lib/drix-media-cache";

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
  Radio,
  Scissors,
  Search,
  Send,
  Settings,
  Users,
  X
} from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { CommandPalette } from "./command-palette";
import { DrixWordmark } from "./drix-wordmark";
export { DrixWordmark };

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
    <div className="flex h-full flex-col border-r border-white/[0.095] bg-[rgba(18,10,14,0.74)] shadow-[inset_-1px_0_0_rgba(255,255,255,0.04),12px_0_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl backdrop-saturate-[155%]">
      <div
        className={`flex h-13 items-center border-b border-white/[0.08] ${
          isCompact ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link href="/" prefetch={false} className="focus:outline-none" title="DRIX STUDIO Overview">
          <DrixWordmark compact={isCompact} />
        </Link>
        {!isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse sidebar ([)"
            aria-label="Collapse sidebar"
            className="hidden rounded p-1 text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white lg:inline-flex cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1.5 text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isCompact && (
        <div className="flex justify-center border-b border-white/[0.08] py-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Expand sidebar ([)"
            aria-label="Expand sidebar"
            className="rounded p-1.5 text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto py-3 ${isCompact ? "px-2" : "px-2.5"}`}>
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-4 last:mb-0">
            {!isCompact && (
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.09em] text-[#71717a]">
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
                    prefetch={false}
                    title={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex min-h-9 items-center rounded-[12px] transition-all duration-150 ${
                      isCompact ? "justify-center p-2" : "gap-2.5 px-2.5 py-[7px]"
                    } text-[13px] font-medium ${
                      active
                        ? "bg-gradient-to-r from-[#ff3746]/20 via-[#c4122f]/14 to-white/[0.04] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_-10px_rgba(224,32,58,0.65)] ring-1 ring-white/[0.10]"
                        : "text-[#b3aab6] hover:bg-white/[0.07] hover:text-[#fbf9fc]"
                    }`}
                  >
                    {active && !isCompact && (
                      <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gradient-to-b from-[#ff5468] to-[#c4122f] shadow-[0_0_10px_rgba(255,84,104,0.8)]" />
                    )}
                    <Icon
                      className={`h-[15px] w-[15px] shrink-0 ${
                        active ? "text-[#ff5468]" : "text-[#a99fab]"
                      }`}
                    />
                    {!isCompact && (
                      <>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {item.tierLabel && (
                          <span className="shrink-0 rounded-full border border-white/[0.12] bg-white/[0.06] px-1.5 py-0.5 text-[8.5px] font-semibold tracking-wider text-[#f5f5f7]">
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

      <div className="border-t border-white/[0.08] bg-white/[0.025] p-2.5">
        <div
          className={`flex items-center rounded-[12px] ${
            isCompact ? "justify-center py-1" : "gap-2.5 px-2 py-1.5"
          }`}
        >
          <Link
            href="/settings"
            title={`${displayName || "Producer"} · Account Settings`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-gradient-to-br from-[#ff5468]/30 to-[#1f1016]/80 text-[11px] font-semibold text-[#fbf9fc] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-[#ff5468]/60"
          >
            {initials || "D"}
          </Link>
          {!isCompact && (
            <>
              <Link href="/settings" className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium text-[#f5f5f7]">
                  {displayName || "Producer"}
                </div>
                <div className="truncate text-[11px] text-[#a1a1aa]">{userEmail}</div>
              </Link>
              <form action={signOut} onSubmit={()=>clearEditorMediaCache()}>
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
    <div className="relative z-10 flex min-h-screen bg-transparent text-[#f5f5f7]">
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
        <header className="sticky top-0 z-20 flex h-13 shrink-0 items-center justify-between gap-4 border-b border-white/[0.095] bg-[rgba(18,10,14,0.62)] px-5 shadow-[inset_0_-1px_0_rgba(255,255,255,0.04),0_10px_30px_-18px_rgba(0,0,0,0.8)] backdrop-blur-xl backdrop-saturate-[155%] sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="studio-keycap rounded-full p-1.5 text-[#b3aab6] hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-[#fbf9fc]">
                {sectionTitle}
              </h1>
              {sectionSubtitle && (
                <p className="hidden truncate text-[11.5px] text-[#b3aab6] sm:block">
                  {sectionSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="hidden h-8 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[12px] font-medium text-[#e4dce6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-white/[0.12] hover:text-white md:inline-flex cursor-pointer"
              title="Open Quick Walkthrough Guide"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-8 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-[12px] font-medium text-[#e4dce6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-white/[0.12] hover:text-white sm:inline-flex cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-[#ff5468]" />
              <span>Command</span>
              <kbd className="rounded-full border border-white/[0.12] bg-black/35 px-1.5 py-0.5 font-mono text-[10px] text-[#b3aab6]">
                ⌘K
              </kbd>
            </button>
            {actions}
          </div>
        </header>

        <main className="drix-studio-main flex-1 px-4 py-4 sm:px-5 sm:py-5">
          <TrialOfferBanner variant="workspace" />
          <StudioOnboardingGuide
            userEmail={userEmail}
            openOverride={guideOpen}
            onCloseOverride={() => setGuideOpen(false)}
          />
          {children}
        </main>

        {/* Pro-App Frosted Glass Bottom Status Bar */}
        <footer className="flex h-7 shrink-0 items-center justify-between border-t border-white/[0.085] bg-[rgba(15,9,12,0.58)] px-5 text-[11px] text-[#b3aab6] backdrop-blur-md sm:px-7">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#a1a1aa]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
              DRIX Studio · Ready
            </span>
            <span className="hidden text-[#71717a] sm:inline">48 kHz</span>
            <span className="hidden text-[#71717a] md:inline">Rec.709</span>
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
