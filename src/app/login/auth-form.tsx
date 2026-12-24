"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { requestPasswordReset, signIn, signInWithProvider, signUp } from "@/app/auth/actions";

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function MicrosoftMark() {
  return (
    <svg width="15" height="15" viewBox="0 0 23 23" aria-hidden="true">
      <path fill="#F25022" d="M1 1h10v10H1z" />
      <path fill="#7FBA00" d="M12 1h10v10H12z" />
      <path fill="#00A4EF" d="M1 12h10v10H1z" />
      <path fill="#FFB900" d="M12 12h10v10H12z" />
    </svg>
  );
}

function ProviderButton({
  provider,
  label,
  icon
}: {
  provider: "google" | "azure";
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <form action={signInWithProvider}>
      <input type="hidden" name="provider" value={provider} />
      <ProviderSubmit label={label} icon={icon} />
    </form>
  );
}

function ProviderSubmit({ label, icon }: { label: string; icon: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[13px] font-medium text-[#f5f5f7] transition-colors hover:border-white/[0.13] hover:bg-[rgba(255,255,255,0.07)] disabled:opacity-50 cursor-pointer"
    >
      {icon}
      {pending ? "Redirecting…" : label}
    </button>
  );
}

function EmailSubmit({ mode }: { mode: "signin" | "signup" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-1 h-10 w-full rounded-lg bg-[#d11a2a] text-[13px] font-medium text-white hover:bg-[#d11a2a] transition-colors disabled:opacity-60 cursor-pointer"
    >
      {pending ? "Please wait…" : mode === "signin" ? "Continue with email" : "Create studio account"}
    </button>
  );
}

export default function AuthForm({ error, message }: { error?: string; message?: string }) {
  const [mode, setMode] = useState<"signin" | "signup" | "recover">("signin");

  return (
    <div>
      {/* Single sign-on providers */}
      <div className="space-y-2.5">
        <ProviderButton provider="google" label="Continue with Google" icon={<GoogleMark />} />
        <ProviderButton provider="azure" label="Continue with Microsoft" icon={<MicrosoftMark />} />
      </div>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-[rgba(255,255,255,0.07)]" />
        <span className="text-[11.5px] text-[#71717a]">or use email</span>
        <div className="h-px flex-1 bg-[rgba(255,255,255,0.07)]" />
      </div>

      <div className="mb-5 grid grid-cols-2 rounded-lg border border-white/[0.09] bg-[rgba(12,12,16,0.62)] p-1">
        {(["signin", "signup"] as const).map(m => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
              mode === m ? "bg-[rgba(255,255,255,0.07)] text-white" : "text-[#71717a] hover:text-[#f5f5f7]"
            }`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form
        className="space-y-4"
        action={mode === "signin" ? signIn : mode === "signup" ? signUp : requestPasswordReset}
      >
        {mode === "signup" && (
          <label className="block space-y-1.5">
            <span className="block text-[12px] font-medium text-[#a1a1aa]">Full name</span>
            <input
              name="display_name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              maxLength={80}
              className="h-10 w-full rounded-lg border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3.5 text-[13.5px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
            />
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="block text-[12px] font-medium text-[#a1a1aa]">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@studio.com"
            required
            className="h-10 w-full rounded-lg border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3.5 text-[13.5px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
          />
        </label>

        {mode !== "recover" && (
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="block text-[12px] font-medium text-[#a1a1aa]">Password</span>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => setMode("recover")}
                  className="text-[11.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              name="password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              className="h-10 w-full rounded-lg border border-white/[0.13] bg-[rgba(12,12,16,0.62)] px-3.5 text-[13.5px] text-white placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
            />
          </label>
        )}

        {error && (
          <div role="alert" className="rounded-lg border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3.5 py-2.5 text-[12.5px] text-[#ff453a]">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="rounded-lg border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-3.5 py-2.5 text-[12.5px] text-[#30d158]">
            {message}
          </div>
        )}

        {mode === "recover" ? (
          <div className="space-y-2.5">
            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#d11a2a] text-[13px] font-medium text-white hover:bg-[#d11a2a] transition-colors cursor-pointer"
            >
              Send recovery link
            </button>
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="h-9 w-full rounded-lg border border-white/[0.13] bg-[rgba(255,255,255,0.07)] text-[12.5px] text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <EmailSubmit mode={mode} />
        )}
      </form>

      <p className="pt-1 text-center text-[11.5px] leading-relaxed text-[#71717a]">
        By continuing, you agree to DRIX STUDIO&apos;s{" "}
        <Link href="/legal/terms" className="text-[#a1a1aa] underline underline-offset-2 hover:text-white">
          Terms &amp; Conditions
        </Link>
        ,{" "}
        <Link href="/legal/privacy" className="text-[#a1a1aa] underline underline-offset-2 hover:text-white">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/legal/cookies" className="text-[#a1a1aa] underline underline-offset-2 hover:text-white">
          Cookie Policy
        </Link>
        .
      </p>
    </div>
  );
}
