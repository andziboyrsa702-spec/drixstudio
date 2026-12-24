"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Plus, Trash2 } from "lucide-react";
import type { BrandGradient, BrandIdentity, BrandPositioning, BrandVoiceExample } from "@/lib/brand-engine";
import { analyzeVoiceCompliance, buildGradientCss, buildGradientSvg } from "@/lib/brand-intelligence";

type Props = {
  identity: BrandIdentity;
  onPatchIdentity: (patch: Partial<BrandIdentity>) => void;
  onCopy: (value: string, label?: string) => void;
  copyState: string;
};

export function BrandIntelligencePanel({ identity, onPatchIdentity, onCopy, copyState }: Props) {
  const [testCopy, setTestCopy] = useState("");
  const gradients = identity.gradients ?? [];
  const positioning: BrandPositioning = identity.positioning ?? {
    mission: "",
    vision: "",
    archetype: "",
    elevatorPitch: "",
    audience: "",
    pillars: []
  };
  const voiceExamples: BrandVoiceExample[] = identity.voiceExamples ?? [];
  const voiceCheck = useMemo(() => analyzeVoiceCompliance(testCopy, identity), [testCopy, identity]);

  function updateGradient(idx: number, patch: Partial<BrandGradient>) {
    onPatchIdentity({
      gradients: gradients.map((g, i) => (i === idx ? { ...g, ...patch } : g))
    });
  }

  function addGradient() {
    onPatchIdentity({
      gradients: [
        ...gradients,
        {
          id: `grad-${Date.now()}`,
          name: `Gradient ${gradients.length + 1}`,
          type: "linear",
          angle: 135,
          stops: [
            { hex: identity.accentColor, position: 0 },
            { hex: identity.surfaceColor, position: 100 }
          ],
          usage: "Cards, covers & hero backdrops"
        }
      ]
    });
  }

  return (
    <div className="space-y-4">
      {/* Multi-Stop Approved Gradients Studio */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#f5f5f7]">Approved Gradients System</h3>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Author linear &amp; radial brand gradients exported as CSS and SVG.
            </p>
          </div>
          <button
            type="button"
            onClick={addGradient}
            className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.16] cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Add gradient
          </button>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {gradients.map((g, idx) => {
            const css = buildGradientCss(g);
            return (
              <div key={g.id} className="space-y-2.5 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3">
                <div className="h-20 w-full rounded border border-white/10" style={{ backgroundImage: css }} />
                <div className="grid grid-cols-[1fr_92px_72px] gap-2">
                  <input
                    value={g.name}
                    onChange={(e) => updateGradient(idx, { name: e.target.value })}
                    className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-medium text-[#f5f5f7] outline-none"
                  />
                  <select
                    value={g.type}
                    onChange={(e) => updateGradient(idx, { type: e.target.value as "linear" | "radial" })}
                    className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 text-[10px] text-[#f5f5f7] outline-none [color-scheme:dark]"
                  >
                    <option value="linear">Linear</option>
                    <option value="radial">Radial</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    max="360"
                    value={g.angle}
                    disabled={g.type === "radial"}
                    onChange={(e) => updateGradient(idx, { angle: Number(e.target.value) })}
                    className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[10px] text-[#f5f5f7] outline-none disabled:opacity-40"
                    title="Angle degrees"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {g.stops.map((s, sIdx) => (
                    <div key={sIdx} className="flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-1">
                      <input
                        type="color"
                        value={s.hex}
                        onChange={(e) =>
                          updateGradient(idx, {
                            stops: g.stops.map((st, k) => (k === sIdx ? { ...st, hex: e.target.value.toUpperCase() } : st))
                          })
                        }
                        className="h-5 w-5 cursor-pointer border-0 bg-transparent"
                      />
                      <span className="font-mono text-[9px] text-[#f5f5f7]">{s.position}%</span>
                    </div>
                  ))}
                  <input
                    value={g.usage}
                    onChange={(e) => updateGradient(idx, { usage: e.target.value })}
                    placeholder="Approved usage…"
                    className="h-7 min-w-[140px] flex-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10px] text-[#a1a1aa] outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCopy(`background-image: ${css};`, `${g.name} CSS`)}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.08] px-2 py-1 text-[9.5px] text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      {copyState.includes(css) ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />} CSS
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopy(buildGradientSvg(g), `${g.name} SVG`)}
                      className="rounded border border-white/[0.08] px-2 py-1 text-[9.5px] text-[#f5f5f7] hover:text-white cursor-pointer"
                    >
                      SVG
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPatchIdentity({ gradients: gradients.filter((_, i) => i !== idx) })}
                    className="rounded border border-white/[0.08] p-1 text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                    title="Delete gradient"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Positioning & Messaging Pillars */}
      <section className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2.5 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <h3 className="text-xs font-semibold text-[#f5f5f7]">Brand Positioning &amp; Strategy</h3>
          <label className="block text-[10px] text-[#a1a1aa]">
            Elevator pitch
            <textarea
              value={positioning.elevatorPitch}
              onChange={(e) => onPatchIdentity({ positioning: { ...positioning, elevatorPitch: e.target.value } })}
              className="mt-1 min-h-16 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-[10px] text-[#a1a1aa]">
              Archetype
              <input
                value={positioning.archetype}
                onChange={(e) => onPatchIdentity({ positioning: { ...positioning, archetype: e.target.value } })}
                className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
              />
            </label>
            <label className="block text-[10px] text-[#a1a1aa]">
              Primary audience
              <input
                value={positioning.audience}
                onChange={(e) => onPatchIdentity({ positioning: { ...positioning, audience: e.target.value } })}
                className="mt-1 h-8 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
              />
            </label>
          </div>
          <label className="block text-[10px] text-[#a1a1aa]">
            Mission
            <textarea
              value={positioning.mission}
              onChange={(e) => onPatchIdentity({ positioning: { ...positioning, mission: e.target.value } })}
              className="mt-1 min-h-14 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
            />
          </label>
          <label className="block text-[10px] text-[#a1a1aa]">
            Vision
            <textarea
              value={positioning.vision}
              onChange={(e) => onPatchIdentity({ positioning: { ...positioning, vision: e.target.value } })}
              className="mt-1 min-h-14 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
            />
          </label>
        </div>

        {/* Messaging Pillars & Voice Tester */}
        <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#f5f5f7]">Messaging Pillars &amp; Live Copy Checker</h3>
            <button
              type="button"
              onClick={() =>
                onPatchIdentity({
                  positioning: {
                    ...positioning,
                    pillars: [...positioning.pillars, { title: "New Pillar", summary: "Supporting proof point." }]
                  }
                })
              }
              className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              + Add pillar
            </button>
          </div>
          <div className="space-y-1.5">
            {positioning.pillars.map((p, idx) => (
              <div key={idx} className="grid grid-cols-[120px_1fr_auto] gap-1.5">
                <input
                  value={p.title}
                  onChange={(e) =>
                    onPatchIdentity({
                      positioning: {
                        ...positioning,
                        pillars: positioning.pillars.map((x, k) => (k === idx ? { ...x, title: e.target.value } : x))
                      }
                    })
                  }
                  className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-medium text-[#f5f5f7] outline-none"
                />
                <input
                  value={p.summary}
                  onChange={(e) =>
                    onPatchIdentity({
                      positioning: {
                        ...positioning,
                        pillars: positioning.pillars.map((x, k) => (k === idx ? { ...x, summary: e.target.value } : x))
                      }
                    })
                  }
                  className="h-7 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[10.5px] text-[#a1a1aa] outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onPatchIdentity({
                      positioning: { ...positioning, pillars: positioning.pillars.filter((_, k) => k !== idx) }
                    })
                  }
                  className="rounded border border-white/[0.08] px-1.5 text-[#71717a] hover:text-[#ff453a] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-white/[0.08] pt-3">
            <label className="block text-[10px] font-medium text-[#f5f5f7]">
              Live Brand Voice Compliance Tester
              <textarea
                value={testCopy}
                onChange={(e) => setTestCopy(e.target.value)}
                placeholder="Paste any headline, caption or ad copy to score against tone, keywords, pillars & avoid terms…"
                className="mt-1 min-h-16 w-full rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
              />
            </label>
            {testCopy.trim().length > 0 && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[10.5px]">
                <span className="font-mono font-semibold text-[#f5f5f7]">Voice Score: {voiceCheck.score}/100</span>
                <span className="text-[#a1a1aa]">
                  {voiceCheck.flaggedAvoidTerms.length > 0
                    ? `Flagged: ${voiceCheck.flaggedAvoidTerms.join(", ")}`
                    : voiceCheck.readabilityNote}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Do / Don't Voice Examples */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#f5f5f7]">Voice Do / Don&apos;t Examples</h3>
          <button
            type="button"
            onClick={() =>
              onPatchIdentity({
                voiceExamples: [...voiceExamples, { context: "Campaign", doText: "", dontText: "" }]
              })
            }
            className="text-[10px] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            + Add example
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {voiceExamples.map((ex, idx) => (
            <div key={idx} className="grid gap-2 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2.5 md:grid-cols-[120px_1fr_1fr_auto]">
              <input
                value={ex.context}
                onChange={(e) =>
                  onPatchIdentity({ voiceExamples: voiceExamples.map((x, k) => (k === idx ? { ...x, context: e.target.value } : x)) })
                }
                placeholder="Context"
                className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-medium text-[#f5f5f7] outline-none"
              />
              <input
                value={ex.doText}
                onChange={(e) =>
                  onPatchIdentity({ voiceExamples: voiceExamples.map((x, k) => (k === idx ? { ...x, doText: e.target.value } : x)) })
                }
                placeholder="DO: Say it like this…"
                className="h-8 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none"
              />
              <input
                value={ex.dontText}
                onChange={(e) =>
                  onPatchIdentity({ voiceExamples: voiceExamples.map((x, k) => (k === idx ? { ...x, dontText: e.target.value } : x)) })
                }
                placeholder="DON'T: Avoid this…"
                className="h-8 rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none"
              />
              <button
                type="button"
                onClick={() => onPatchIdentity({ voiceExamples: voiceExamples.filter((_, k) => k !== idx) })}
                className="rounded border border-white/[0.08] px-2 text-[#71717a] hover:text-[#ff453a] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
