"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
  Radio,
  Scissors,
  Send,
  Settings,
  Users,
  X
} from "lucide-react";
import { signOut } from "@/app/auth/actions";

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
    title: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: Home },
      { href: "/projects", label: "Projects", icon: Folder },
      { href: "/media", label: "Media Library", icon: HardDrive }
    ]
  },
  {
    title: "Studios",
    items: [
      { href: "/editor", label: "Video Editor", icon: Film, matchPrefix: "/editor" },
      { href: "/live", label: "Live Studio", icon: Radio },
      { href: "/audio", label: "Audio Studio", icon: AudioLines },
      { href: "/podcast", label: "Podcast Studio", icon: Mic2 },
      { href: "/shorts", label: "Shorts Factory", icon: Scissors }
    ]
  },
  {
    title: "Delivery",
    items: [
      { href: "/brand", label: "Brand Library", icon: Palette },
      { href: "/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/publishing", label: "Publishing", icon: Send }
    ]
  },
  {
    title: "Studio",
    items: [
      { href: "/team", label: "Team", icon: Users },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/billing", label: "Billing & Usage", icon: CreditCard }
    ]
  }
];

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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111111] border-r border-[#222222]">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" className="focus:outline-none">
          <DrixWordmark />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-[#8a8a8a] hover:bg-[#1e1e1e] hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-5 last:mb-0">
            <div className="px-2.5 pb-1.5 text-[11px] font-medium text-[#666666]">
              {group.title}
            </div>
            <nav className="space-y-0.5">
              {group.items.map(item => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-[#222222] text-white"
                        : "text-[#9a9a9a] hover:bg-[#191919] hover:text-[#e6e6e6]"
                    }`}
                  >
                    <Icon
                      className={`h-[15px] w-[15px] shrink-0 ${
                        active ? "text-white" : "text-[#6e6e6e]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-[#1f1f1f] p-3">
        <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#242424] text-[11px] font-medium text-[#e6e6e6]">
            {initials || "D"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-medium text-[#ededed]">
              {displayName || "Producer"}
            </div>
            <div className="truncate text-[11px] text-[#6e6e6e]">{userEmail}</div>
          </div>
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
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#f2f2f2]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[228px] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[248px] max-w-[82vw]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[228px]">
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

          <div className="flex shrink-0 items-center gap-2.5">{actions}</div>
        </header>

        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-7">{children}</main>
      </div>
    </div>
  );
}
