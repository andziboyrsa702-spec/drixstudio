"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";

export default function AcceptTeamInvitationPage() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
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
    <main className="min-h-screen bg-[#101319] px-5 py-20 text-white">
      <div className="mx-auto max-w-lg rounded-xl border border-[#2c3442] bg-[#1b2028] p-7">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#c65a62]">DRIX STUDIO</p>
        <h1 className="mt-3 text-2xl font-semibold">Join a project team</h1>
        <p className="mt-2 text-sm text-[#9ca3af]">Sign in using the email address that received this invitation, then accept access to the project.</p>
        {error && <p role="alert" className="mt-4 rounded border border-red-900 bg-red-950/30 p-3 text-sm text-red-300">{error}</p>}
        {message && <p className="mt-4 text-sm text-emerald-300">{message}</p>}
        <div className="mt-6 flex gap-3">
          <button disabled={!token || busy} onClick={() => void accept()} className="rounded-md bg-[#b83b44] px-4 py-2.5 text-sm font-medium disabled:opacity-50">{busy ? "Accepting…" : "Accept invitation"}</button>
          <Link href="/login" className="rounded-md border border-[#3a4352] px-4 py-2.5 text-sm">Sign in</Link>
        </div>
      </div>
    </main>
  );
}
