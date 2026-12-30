"use client";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body style={{ margin: 0, background: "radial-gradient(66vw 62vw at 12% 10%, rgba(196,18,47,0.34), transparent 72%), #0a0608", color: "#fbf9fc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, width: "100%", border: "1px solid rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.06)", backdropFilter: "blur(18px) saturate(155%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16), 0 24px 50px -18px rgba(0,0,0,0.82)", borderRadius: 20, padding: 24, textAlign: "center" }}>
            <h1 style={{ fontSize: 18, margin: 0 }}>DRIX Studio encountered a critical error</h1>
            <p style={{ fontSize: 12, color: "#b3aab6", marginTop: 8 }}>
              {error.message || "Please reload the workspace to recover."}
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, background: "#c4122f", color: "#fff", border: 0, borderRadius: 10, padding: "8px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
            >
              Reload workspace
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
