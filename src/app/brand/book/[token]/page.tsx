import crypto from "node:crypto";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  buildContrastMatrix,
  buildTypeScale,
  formatCmyk,
  formatHsl,
  generateTonalScale,
  normalizeBrandIdentity,
  normalizeHex,
  type BrandIdentity
} from "@/lib/brand-engine";
import { buildGradientCss } from "@/lib/brand-intelligence";

export const dynamic = "force-dynamic";

export default async function PublicBrandBookPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { data: pub } = await supabase
    .from("brand_book_publications")
    .select("title, version, snapshot, expires_at, revoked_at")
    .eq("share_token_hash", tokenHash)
    .maybeSingle();

  if (!pub || pub.revoked_at) notFound();
  if (pub.expires_at && new Date(pub.expires_at).getTime() < Date.now()) notFound();

  const snap = (pub.snapshot ?? {}) as {
    name?: string;
    description?: string;
    status?: string;
    version?: number;
    publishedAt?: string;
    identity?: Partial<BrandIdentity>;
  };

  const identity = normalizeBrandIdentity(snap.identity);
  const name = snap.name || pub.title;
  const matrix = buildContrastMatrix(identity.palette);
  const typeScale = buildTypeScale(identity.typography.baseSizePx ?? 16, identity.typography.scaleRatio ?? 1.25);
  const accentScale = generateTonalScale(identity.accentColor);

  return (
    <div className="drix-public-doc min-h-screen px-3 py-6 text-[var(--ink-primary)] sm:px-6">
      <div className="glass-panel mx-auto max-w-5xl rounded-3xl px-6 py-10 sm:px-14">
        <header className="border-b border-white/[0.16] pb-8">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--ink-secondary)]">
            Living Brand Book · Published Snapshot v{pub.version}
          </div>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">{name}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
            {snap.description || "Approved visual identity and communication specification."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span>WCAG AA: {matrix.passingAaPairs}/{matrix.totalDistinctPairs} pairs</span>
            {snap.publishedAt && <span>Published {new Date(snap.publishedAt).toLocaleDateString()}</span>}
          </div>
        </header>

        {identity.positioning && (
          <section className="border-b border-white/[0.16] py-10">
            <h2 className="text-lg font-semibold">Positioning &amp; Voice</h2>
            <p className="mt-3 text-base font-medium text-[var(--ink-secondary)]">{identity.positioning.elevatorPitch}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.16] p-4">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">Mission</div>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">{identity.positioning.mission}</p>
              </div>
              <div className="rounded-2xl border border-white/[0.16] p-4">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">Archetype &amp; Tone</div>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">{identity.positioning.archetype} — {identity.voice.tone}</p>
              </div>
            </div>
          </section>
        )}

        <section className="border-b border-white/[0.16] py-10">
          <h2 className="text-lg font-semibold">Colour System &amp; Tonal Scale</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {identity.palette.map((c, idx) => (
              <div key={`${idx}-${c.name}`} className="overflow-hidden rounded-2xl border border-white/[0.16]">
                <div className="h-24" style={{ backgroundColor: normalizeHex(c.hex) }} />
                <div className="p-3">
                  <div className="text-xs font-semibold">{c.name}</div>
                  <div className="font-mono text-[11px] text-[var(--ink-secondary)]">{normalizeHex(c.hex)}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-secondary)]">{formatHsl(c.hex)}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-secondary)]">{formatCmyk(c.hex)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-6 gap-1.5 sm:grid-cols-11">
            {accentScale.map((stop) => (
              <div key={stop.step}>
                <div className="h-10 rounded-sm border border-black/10" style={{ backgroundColor: stop.hex }} />
                <div className="mt-1 font-mono text-[9px] text-[var(--ink-secondary)]">{stop.step}</div>
              </div>
            ))}
          </div>
          {(identity.gradients?.length ?? 0) > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {identity.gradients!.map((g) => (
                <div key={g.id} className="overflow-hidden rounded-2xl border border-white/[0.16]">
                  <div className="h-20" style={{ backgroundImage: buildGradientCss(g) }} />
                  <div className="p-3 text-xs">
                    <div className="font-semibold">{g.name}</div>
                    <div className="font-mono text-[10px] text-[var(--ink-secondary)]">{g.usage}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border-b border-white/[0.16] py-10">
          <h2 className="text-lg font-semibold">Typography Scale</h2>
          <p className="mt-1 font-mono text-xs text-[var(--ink-secondary)]">
            Heading: {identity.typography.heading} · Body: {identity.typography.body} · Caption: {identity.typography.caption}
          </p>
          <div className="mt-5 divide-y divide-white/[0.16]">
            {typeScale.map((s) => (
              <div key={s.role} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6">
                <span className="w-32 shrink-0 font-mono text-[11px] text-[var(--ink-secondary)]">{s.label} · {s.px}px</span>
                <span style={{ fontSize: `${Math.min(s.px, 38)}px`, lineHeight: s.lineHeight, fontWeight: s.weight }}>
                  {s.sample}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="py-10">
          <h2 className="text-lg font-semibold">Usage Guidelines</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-secondary)]">{identity.guidelines}</p>
        </section>
      </div>
    </div>
  );
}
