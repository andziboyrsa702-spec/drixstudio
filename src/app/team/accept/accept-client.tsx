"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptInvitationClient({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function accept() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/team/accept-invitation", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not accept invitation.");
      setMessage("Invitation accepted. Opening your team workspace…");
      router.push("/team");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not accept invitation.");
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[var(--canvas)] px-5 py-20 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-lg rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-7">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#ff453a]">DRIX STUDIO</p>
        <h1 className="mt-3 text-2xl font-semibold">Join a project team</h1>
        <p className="mt-2 text-sm text-[#a1a1aa]">Sign in using the email address that received this invitation, then accept access to the project.</p>
        {error && <p role="alert" className="mt-4 rounded border border-red-900 bg-red-950/30 p-3 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mt-4 text-sm text-emerald-300">{message}</p>}
        <div className="mt-6 flex gap-3">
          <button disabled={!token || busy} onClick={() => void accept()} className="rounded-md bg-[#d11a2a] px-4 py-2.5 text-sm font-medium disabled:opacity-50">{busy ? "Accepting…" : "Accept invitation"}</button>
          <Link href="/login" className="rounded-md border border-white/[0.11] px-4 py-2.5 text-sm">Sign in</Link>
        </div>
      </div>
    </main>
  );
}
