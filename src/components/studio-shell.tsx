"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AudioLines,
  CreditCard,
  Film,
  Folder,
  HardDrive,
  Home,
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

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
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
      { href: "/media", label: "Media Library", icon: HardDrive }
    ]
  },
  {
    title: "STUDIOS",
    items: [
      { href: "/editor", label: "Video Editor", icon: Film, matchPrefix: "/editor" },
      { href: "/audio", label: "Audio Studio", icon: AudioLines },
      { href: "/podcast", label: "Podcast Studio", icon: Mic2 },
      { href: "/live", label: "Live Studio", icon: Radio },
      { href: "/shorts", label: "Shorts Factory", icon: Scissors }
    ]
  },
  {
    title: "PRODUCTION",
    items: [
      { href: "/brand", label: "Brand Library", icon: Palette },
      { href: "/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/publishing", label: "Publishing & Delivery", icon: Send }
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
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[#f2f2f2]"
      >
        <rect x="2" y="3" width="20" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9.5 8.5V15.5L15.5 12L9.5 8.5Z" fill="currentColor" />
      </svg>
      {!compact && (
        <span className="text-[13px] font-semibold tracking-[0.18em] text-[#f2f2f2]">
          DRIX <span className="font-normal text-[#808080]">STUDIO</span>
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

  // Global Ctrl+K / Cmd+K Command Palette & '[' Sidebar Collapse shortcut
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
    <div className="flex h-full flex-col border-r border-[#222222] bg-[#111111]">
      <div className={`flex h-14 items-center ${isCompact ? "justify-center px-2" : "justify-between px-4"}`}>
        <Link href="/" className="focus:outline-none" title="DRIX STUDIO Overview">
          <DrixWordmark compact={isCompact} />
        </Link>
        {!isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse sidebar ([)"
            aria-label="Collapse sidebar"
            className="hidden rounded-md p-1.5 text-[#787878] hover:bg-[#1e1e1e] hover:text-white lg:inline-flex cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-[#8a8a8a] hover:bg-[#1e1e1e] hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isCompact && (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Expand sidebar ([)"
            aria-label="Expand sidebar"
            className="rounded-md p-1.5 text-[#787878] hover:bg-[#1e1e1e] hover:text-white cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto py-2 ${isCompact ? "px-2" : "px-3"}`}>
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-4 last:mb-0">
            {!isCompact && (
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.08em] text-[#606060]">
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
                    className={`flex items-center rounded-md transition-colors ${
                      isCompact ? "justify-center p-2" : "gap-2.5 px-2.5 py-[7px]"
                    } text-[13px] font-medium ${
                      active
                        ? "bg-[#222222] text-white"
                        : "text-[#9a9a9a] hover:bg-[#191919] hover:text-[#e6e6e6]"
                    }`}
                  >
                    <Icon
                      className={`h-[15px] w-[15px] shrink-0 ${
                        active ? "text-white" : "text-[#707070]"
                      }`}
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-[#1f1f1f] p-2.5">
        <div className={`flex items-center rounded-md ${isCompact ? "justify-center py-1" : "gap-2.5 px-2 py-1.5"}`}>
          <Link
            href="/settings"
            title={`${displayName || "Producer"} · Account Settings`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#242424] text-[11px] font-medium text-[#e6e6e6] hover:bg-[#303030]"
          >
            {initials || "D"}
          </Link>
          {!isCompact && (
            <>
              <Link href="/settings" className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium text-[#ededed]">
                  {displayName || "Producer"}
                </div>
                <div className="truncate text-[11px] text-[#6e6e6e]">{userEmail}</div>
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-md p-1.5 text-[#757575] transition-colors hover:bg-[#1f1f1f] hover:text-white cursor-pointer"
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
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#f2f2f2]">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-150 lg:block ${
          collapsed ? "w-[60px]" : "w-[228px]"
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
          <aside className="relative z-10 w-[248px] max-w-[82vw]">{renderSidebar(false)}</aside>
        </div>
      )}

      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-150 ${
          collapsed ? "lg:pl-[60px]" : "lg:pl-[228px]"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#1f1f1f] bg-[#0a0a0a]/90 px-5 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-[#2a2a2a] bg-[#161616] p-1.5 text-[#a1a1a1] hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[#f5f5f5]">
                {sectionTitle}
              </h1>
              {sectionSubtitle && (
                <p className="hidden truncate text-[12px] text-[#7a7a7a] sm:block">
                  {sectionSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="studio-keycap hidden h-8 items-center gap-2 rounded-md px-2.5 text-[12px] text-[#9a9a9a] hover:text-white sm:inline-flex cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Command</span>
              <kbd className="rounded border border-[#2f2f2f] bg-[#111] px-1 font-mono text-[10px] text-[#808080]">
                ⌘K
              </kbd>
            </button>
            {actions}
          </div>
        </header>

        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-7">{children}</main>
      </div>
    </div>
  );
}
