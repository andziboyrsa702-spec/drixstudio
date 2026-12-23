import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function CookiesPage() {
  return (
    <main className="min-h-screen bg-[var(--canvas)] px-6 py-12 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/settings" className="inline-flex items-center gap-1.5 text-[13px] text-[#909090] hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to DRIX STUDIO
        </Link>

        <header className="space-y-2 border-b border-[#2a313f] pb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Cookie &amp; Local Storage Policy</h1>
          <p className="text-[13px] text-[#888888]">Effective Date: December 8, 2026 · DRIX STUDIO Platform</p>
        </header>

        <section className="space-y-3 text-[14px] leading-relaxed text-[#c4c4c4]">
          <h2 className="text-[16px] font-semibold text-white">1. Essential Authentication Cookies</h2>
          <p>
            DRIX STUDIO uses strictly necessary HTTP-only session cookies via DRIX STUDIO Auth to keep you securely
            signed in across tabs and desktop sessions. We do not use third-party advertising or cross-site tracking
            cookies.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">2. Local Workspace Persistence</h2>
          <p>
            To prevent losing your Audio Studio EQ/FX racks, custom presets, and studio preferences when navigating
            between modules, DRIX STUDIO stores non-sensitive workspace state in your browser&apos;s localStorage. You
            can clear this anytime under Settings → Notifications &amp; Cache.
          </p>
        </section>

        <footer className="flex gap-4 border-t border-[#2a313f] pt-6 text-[12.5px] text-[#888888]">
          <Link href="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/legal/policies" className="text-[#e47b83] hover:text-white">Full Policy Centre</Link>
        </footer>
      </div>
    </main>
  );
}
