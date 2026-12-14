import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#13161b] px-6 py-12 text-[#e6e6e6]">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/settings" className="inline-flex items-center gap-1.5 text-[13px] text-[#909090] hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to DRIX STUDIO
        </Link>

        <header className="space-y-2 border-b border-[#2a313f] pb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Privacy Policy</h1>
          <p className="text-[13px] text-[#888888]">Effective Date: December 8, 2026 · DRIX STUDIO Platform</p>
        </header>

        <section className="space-y-3 text-[14px] leading-relaxed text-[#c4c4c4]">
          <h2 className="text-[16px] font-semibold text-white">1. Data We Collect</h2>
          <p>
            We collect only the account information needed to authenticate and operate your workspace: email address,
            profile name, studio metadata, project definitions, timeline edits, and media files you explicitly upload.
            When signing in with Google or Microsoft, we receive your basic profile identity and email address.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">2. Camera, Microphone &amp; Screen Permissions</h2>
          <p>
            Live Studio and Audio Studio access your camera, microphone, or display capture only when you explicitly
            arm or connect them. Live camera and audio streams are processed locally on your device and are never
            uploaded unless you click Save to Project Library.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">3. Security &amp; Data Isolation</h2>
          <p>
            All cloud database tables and media storage buckets enforce strict PostgreSQL Row-Level Security (RLS) so
            only authorized project owners and invited team members can access project assets. Media URLs are signed
            and time-limited.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">4. Your Rights &amp; Data Deletion</h2>
          <p>
            You may edit your profile, export your projects, delete media assets, or sign out of all active sessions at
            any time from Account &amp; Studio Settings.
          </p>
        </section>

        <footer className="flex gap-4 border-t border-[#2a313f] pt-6 text-[12.5px] text-[#888888]">
          <Link href="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/legal/cookies" className="hover:text-white">Cookie Policy</Link>
          <Link href="/legal/policies" className="text-[#e47b83] hover:text-white">Full Policy Centre</Link>
        </footer>
      </div>
    </main>
  );
}
