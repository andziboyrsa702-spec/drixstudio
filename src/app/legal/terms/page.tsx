import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="relative z-10 min-h-screen px-6 py-12 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/settings" className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a1aa] hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to DRIX STUDIO
        </Link>

        <header className="space-y-2 border-b border-white/[0.11] pb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Terms of Service &amp; Conditions</h1>
          <p className="text-[13px] text-[#a1a1aa]">Effective Date: December 8, 2026 · DRIX STUDIO Platform</p>
        </header>

        <section className="space-y-3 text-[14px] leading-relaxed text-[#a1a1aa]">
          <h2 className="text-[16px] font-semibold text-white">1. Acceptance of Terms</h2>
          <p>
            By creating an account, accessing the DRIX STUDIO web platform, or installing the DRIX STUDIO Desktop
            application, you agree to these Terms of Service and our Privacy Policy.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">2. Creator Content Ownership</h2>
          <p>
            You retain 100% ownership and intellectual property rights to all raw footage, audio recordings, brand
            assets, projects, captions, and exported masters you upload or produce in DRIX STUDIO. We only process
            your media strictly to provide editing, audio engineering, cloud storage, transcription, and rendering
            features you initiate.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">3. Acceptable Use</h2>
          <p>
            You agree not to upload unlawful, infringing, or harmful material, attempt to bypass authentication or
            row-level security controls, or abuse rendering infrastructure. You are responsible for ensuring you hold
            rights or licenses for all video, music, and third-party camera streams processed through the platform.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">4. Accounts, Billing &amp; Subscriptions</h2>
          <p>
            Accounts may be accessed via email/password, Google OAuth, or Microsoft OAuth. Paid studio plans renew
            according to the billing cycle selected at checkout and may be canceled at any time from Billing &amp; Usage.
          </p>

          <h2 className="pt-3 text-[16px] font-semibold text-white">5. Service Availability &amp; Liability</h2>
          <p>
            DRIX STUDIO is provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis. Always maintain
            local backups of irreplaceable master footage. To the fullest extent permitted by law, DRIX STUDIO is not
            liable for indirect or consequential damages resulting from data loss or third-party service outages.
          </p>
        </section>

        <footer className="flex gap-4 border-t border-white/[0.11] pt-6 text-[12.5px] text-[#a1a1aa]">
          <Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/legal/cookies" className="hover:text-white">Cookie Policy</Link>
          <Link href="/legal/policies" className="text-[#ff453a] hover:text-white">Full Policy Centre</Link>
        </footer>
      </div>
    </main>
  );
}
