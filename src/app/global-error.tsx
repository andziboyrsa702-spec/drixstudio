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
      <body style={{ margin: 0, background: "#000000", color: "#f4f4f4", fontFamily: "Inter, -apple-system, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, width: "100%", border: "1px solid #1d1d1d", background: "#0e0e0e", borderRadius: 8, padding: 24, textAlign: "center" }}>
            <h1 style={{ fontSize: 18, margin: 0 }}>DRIX Studio encountered a critical error</h1>
            <p style={{ fontSize: 12, color: "#8a8a8a", marginTop: 8 }}>
              {error.message || "Please reload the workspace to recover."}
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, background: "#c91522", color: "#fff", border: 0, borderRadius: 6, padding: "8px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
            >
              Reload workspace
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
