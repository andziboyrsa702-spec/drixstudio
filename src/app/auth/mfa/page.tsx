"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function MfaChallengePage() {
  const router = useRouter();
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/login"); return; }
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) { setError(listError.message); setReady(true); return; }
      const factor = data.totp.find(item => item.status === "verified");
      if (!factor) { router.replace("/"); return; }
      setFactorId(factor.id); setReady(true);
    })();
  }, [router]);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!factorId || !/^\d{6}$/.test(code.trim())) { setError("Enter the six-digit code from your authenticator app."); return; }
    setBusy(true); setError("");
    try {
      const supabase = createClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code: code.trim() });
      if (verifyError) throw verifyError;
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The authenticator code could not be verified.");
    } finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101319] px-5 text-white">
      <section className="w-full max-w-md rounded-xl border border-[#2c3442] bg-[#1b2028] p-7">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#c65a62]">DRIX STUDIO SECURITY</p>
        <h1 className="mt-3 text-2xl font-semibold">Verify it’s you</h1>
        <p className="mt-2 text-sm leading-6 text-[#9ca3af]">Enter the current six-digit code from your authenticator app to continue to your studio.</p>
        {error && <p role="alert" className="mt-4 rounded border border-red-900 bg-red-950/30 p-3 text-xs text-red-300">{error}</p>}
        <form onSubmit={e => void verify(e)} className="mt-5 space-y-3">
          <input autoFocus inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="h-12 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-4 text-center font-mono text-xl tracking-[.4em] text-white"/>
          <button disabled={!ready || busy || code.length !== 6} className="h-11 w-full rounded-md bg-[#b83b44] text-sm font-semibold text-white disabled:opacity-50">{busy ? "Verifying…" : "Verify and continue"}</button>
        </form>
        <p className="mt-4 text-[11px] text-[#727b89]">If you no longer have access to your authenticator, use your account recovery process.</p>
      </section>
    </main>
  );
}
