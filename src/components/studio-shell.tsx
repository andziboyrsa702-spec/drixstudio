"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  AudioLines,
  CreditCard,
  Film,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Mic2,
  Palette,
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
    title: "Production",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/editor", label: "Video Editor", icon: Film, matchPrefix: "/editor" },
      { href: "/audio", label: "Audio Studio", icon: AudioLines },
      { href: "/podcast", label: "Podcast Studio", icon: Mic2 },
      { href: "/shorts", label: "Shorts Factory", icon: Scissors }
    ]
  },
  {
    title: "Assets & Delivery",
    items: [
      { href: "/media", label: "Media Library", icon: HardDrive },
      { href: "/brand", label: "Brand Library", icon: Palette },
      { href: "/publishing", label: "Publishing Centre", icon: Send },
      { href: "/templates", label: "Templates", icon: LayoutTemplate }
    ]
  },
  {
    title: "Studio",
    items: [
      { href: "/team", label: "Team Workspace", icon: Users },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/billing", label: "Billing & Usage", icon: CreditCard }
    ]
  }
];

export function DrixWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[#e0a130]/60 bg-[#17191e] font-mono text-[13px] font-bold tracking-tight text-[#f0b94e]">
        D
        <span className="absolute -right-[2px] -top-[2px] h-1.5 w-1.5 rounded-full bg-[#e0a130]" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[13px] font-semibold tracking-[0.16em] text-[#eceef2]">
            DRIX <span className="font-normal text-[#8e96a5]">STUDIO</span>
          </span>
          <span className="mt-0.5 font-mono text-[9px] tracking-[0.14em] text-[#687080]">
            POST-PRODUCTION
          </span>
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
    <div className="flex h-full flex-col bg-[#0e1014] border-r border-[#222730]">
      <div className="flex h-14 items-center justify-between border-b border-[#222730] px-4">
        <Link href="/" className="focus:outline-none">
          <DrixWordmark />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1 text-[#9aa2b1] hover:bg-[#1c2026] hover:text-[#eceef2] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-4 last:mb-0">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#687080]">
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
                    className={`group flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium transition-colors ${
                      active
                        ? "bg-[#1c2028] text-[#eceef2] border border-[#323846]"
                        : "border border-transparent text-[#9aa2b1] hover:bg-[#16191f] hover:text-[#eceef2]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#f0b94e]" : "text-[#687080] group-hover:text-[#9aa2b1]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#e0a130]" />}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-[#222730] p-3">
        <div className="flex items-center gap-2.5 rounded-[3px] bg-[#14171c] border border-[#222730] px-2.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#222732] font-mono text-[11px] font-semibold text-[#f0b94e]">
            {initials || "DS"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-medium text-[#eceef2]">
              {displayName || "Studio Operator"}
            </div>
            <div className="truncate font-mono text-[10px] text-[#687080]">{userEmail}</div>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              title="Sign out"
              aria-label="Sign out"
              className="rounded p-1.5 text-[#7f8899] hover:bg-[#232830] hover:text-[#eceef2]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0a0b0d] text-[#eceef2]">
      {/* Desktop Fixed Rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[248px] max-w-[82vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Panel */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[232px]">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#222730] bg-[#0e1014]/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-[3px] border border-[#2a303b] bg-[#16191e] p-1.5 text-[#9aa2b1] hover:text-[#eceef2] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[14px] font-semibold tracking-tight text-[#eceef2]">
                  {sectionTitle}
                </h1>
                <span className="hidden rounded-[2px] border border-[#28322e] bg-[#121d19] px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#3fc194] sm:inline-block">
                  ONLINE
                </span>
              </div>
              {sectionSubtitle && (
                <p className="hidden truncate text-[11px] text-[#7c8494] sm:block">
                  {sectionSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
