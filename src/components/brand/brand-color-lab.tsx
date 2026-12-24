"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Copy, Plus, Trash2 } from "lucide-react";
import {
  buildContrastMatrix,
  contrastRatio,
  formatCmyk,
  formatHsl,
  generateColorHarmonies,
  generateTonalScale,
  normalizeHex,
  simulateColorBlindness,
  type BrandPaletteToken,
  type ColorBlindnessMode,
  type HarmonyMode
} from "@/lib/brand-engine";

const ROLE_OPTIONS = ["primary", "accent", "surface", "text", "support", "border", "muted", "signal"];
const HARMONY_MODES: Array<{ id: HarmonyMode; label: string }> = [
  { id: "monochromatic", label: "Mono" },
  { id: "analogous", label: "Analogous" },
  { id: "complementary", label: "Complement" },
  { id: "triadic", label: "Triadic" },
  { id: "split-complementary", label: "Split" }
];
const CVD_MODES: Array<{ id: ColorBlindnessMode; label: string }> = [
  { id: "normal", label: "Normal" },
  { id: "protanopia", label: "Protanopia" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "tritanopia", label: "Tritanopia" }
];

type Props = {
  palette: BrandPaletteToken[];
  textColor: string;
  surfaceColor: string;
  onChangePalette: (next: BrandPaletteToken[]) => void;
  onCopy: (value: string, label?: string) => void;
  copyState: string;
};

export function BrandColorLab({
  palette,
  textColor,
  surfaceColor,
  onChangePalette,
  onCopy,
  copyState
}: Props) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>("complementary");
  const [cvdMode, setCvdMode] = useState<ColorBlindnessMode>("normal");
  const [hexDrafts, setHexDrafts] = useState<Record<number, string>>({});

  const safeIdx = Math.min(selectedIdx, Math.max(0, palette.length - 1));
  const selectedToken = palette[safeIdx] ?? { name: "Accent", hex: "#ED1C2B", role: "accent" };

  const matrix = useMemo(() => buildContrastMatrix(palette), [palette]);
  const tonalScale = useMemo(() => generateTonalScale(selectedToken.hex), [selectedToken.hex]);
  const harmonies = useMemo(
    () => generateColorHarmonies(selectedToken.hex, harmonyMode),
    [selectedToken.hex, harmonyMode]
  );
  const primaryContrast = contrastRatio(textColor, surfaceColor);

  function updateToken(index: number, patch: Partial<BrandPaletteToken>) {
    onChangePalette(palette.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  }

  function moveToken(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= palette.length) return;
    const next = [...palette];
    [next[index], next[target]] = [next[target], next[index]];
    onChangePalette(next);
    setSelectedIdx(target);
  }

  function removeToken(index: number) {
    if (palette.length <= 2) return;
    onChangePalette(palette.filter((_, i) => i !== index));
    setSelectedIdx((cur) => Math.max(0, cur >= index ? cur - 1 : cur));
  }

  function addToken(name?: string, hex?: string, role = "support") {
    onChangePalette([
      ...palette,
      {
        name: name ?? `Token ${palette.length + 1}`,
        hex: normalizeHex(hex ?? "#737373", "#737373"),
        role
      }
    ]);
  }

  function copyScaleCss() {
    const slug = selectedToken.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "brand";
    const css = tonalScale.map((s) => `  --brand-${slug}-${s.step}: ${s.hex};`).join("\n");
    onCopy(css, `${selectedToken.name} tonal CSS`);
  }

  return (
    <div className="space-y-4">
      {/* Editable token cards */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#f5f5f7]">Colour Tokens</h3>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Select any token to drive the tonal scale, harmony generator and contrast inspection.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1 font-mono text-[10px] text-[#a1a1aa]">
              Text / Surface {primaryContrast.toFixed(2)}:1 · {primaryContrast >= 7 ? "AAA" : primaryContrast >= 4.5 ? "AA" : primaryContrast >= 3 ? "AA Large" : "Fail"}
            </span>
            <button
              type="button"
              onClick={() => addToken()}
              className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.11] hover:bg-[rgba(18,18,24,0.58)]"
            >
              <Plus className="h-3 w-3" /> Add token
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {palette.map((token, idx) => {
            const hex = normalizeHex(token.hex);
            const active = idx === safeIdx;
            const draft = hexDrafts[idx] ?? hex;
            return (
              <div
                key={`${idx}-${token.role}`}
                onClick={() => setSelectedIdx(idx)}
                className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                  active
                    ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)]"
                    : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.08]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <label className="relative h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded border border-white/15">
                    <span className="block h-full w-full" style={{ backgroundColor: hex }} />
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setHexDrafts((prev) => ({ ...prev, [idx]: val }));
                        updateToken(idx, { hex: val });
                      }}
                      className="sr-only"
                      aria-label={`Pick ${token.name} colour`}
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      value={token.name}
                      onChange={(e) => updateToken(idx, { name: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-transparent text-xs font-semibold text-[#f5f5f7] outline-none"
                      aria-label="Token name"
                    />
                    <div className="flex items-center gap-1.5">
                      <select
                        value={ROLE_OPTIONS.includes(token.role) ? token.role : "support"}
                        onChange={(e) => updateToken(idx, { role: e.target.value })}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 text-[10px] text-[#a1a1aa] outline-none"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        value={draft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setHexDrafts((prev) => ({ ...prev, [idx]: raw }));
                          if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(raw.trim())) {
                            updateToken(idx, { hex: normalizeHex(raw) });
                          }
                        }}
                        onBlur={() => setHexDrafts((prev) => {
                          const copy = { ...prev };
                          delete copy[idx];
                          return copy;
                        })}
                        className="w-[74px] rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#f5f5f7] outline-none focus:border-white/[0.16]"
                        aria-label={`${token.name} hex code`}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveToken(idx, -1);
                      }}
                      disabled={idx === 0}
                      className="rounded border border-white/[0.08] p-1 text-[#71717a] hover:text-[#f5f5f7] disabled:opacity-25"
                      title="Move up"
                    >
                      <ArrowUp className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveToken(idx, 1);
                      }}
                      disabled={idx === palette.length - 1}
                      className="rounded border border-white/[0.08] p-1 text-[#71717a] hover:text-[#f5f5f7] disabled:opacity-25"
                      title="Move down"
                    >
                      <ArrowDown className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2 font-mono text-[10px] text-[#a1a1aa]">
                  <span className="truncate">{formatHsl(hex)}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(hex, `${token.name} HEX`);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.08] px-1.5 py-0.5 text-[9px] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
                      title="Copy HEX"
                    >
                      {copyState === hex ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
                      HEX
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(formatCmyk(hex), `${token.name} CMYK`);
                      }}
                      className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[9px] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
                      title="Copy CMYK"
                    >
                      CMYK
                    </button>
                    <button
                      type="button"
                      disabled={palette.length <= 2}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeToken(idx);
                      }}
                      className="rounded border border-white/[0.08] p-1 text-[#71717a] hover:border-white/[0.11] hover:text-[#ff453a] disabled:opacity-25"
                      title="Remove token"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tonal scale 50-950 */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#f5f5f7]">
              Tonal Scale (50–950) · <span className="font-mono text-[#a1a1aa]">{selectedToken.name}</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Click any stop to copy its HEX code or export the complete CSS ramp.
            </p>
          </div>
          <button
            type="button"
            onClick={copyScaleCss}
            className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-2.5 py-1.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.11]"
          >
            <Copy className="h-3 w-3" /> Copy CSS ramp
          </button>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-11">
          {tonalScale.map((stop) => (
            <button
              key={stop.step}
              type="button"
              onClick={() => onCopy(stop.hex, `${selectedToken.name} ${stop.step}`)}
              className="group rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1 text-left hover:border-white/[0.16]"
              title={`Copy ${stop.hex} (vs White ${stop.contrastVsWhite.toFixed(1)}:1 / vs Black ${stop.contrastVsBlack.toFixed(1)}:1)`}
            >
              <div
                className="h-11 w-full rounded-sm border border-white/10"
                style={{ backgroundColor: stop.hex }}
              />
              <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] text-[#f5f5f7]">
                <span>{stop.step}</span>
                {copyState === stop.hex && <Check className="h-2.5 w-2.5 text-[#f5f5f7]" />}
              </div>
              <div className="font-mono text-[9px] text-[#71717a] group-hover:text-[#a1a1aa]">{stop.hex}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Harmonies + Color-Blindness simulation */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#f5f5f7]">Colour Harmonies</h3>
            <div className="flex flex-wrap gap-1">
              {HARMONY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHarmonyMode(m.id)}
                  className={`rounded border px-2 py-1 text-[10px] ${
                    harmonyMode === m.id
                      ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-[#f5f5f7]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            {harmonies.map((h) => (
              <div key={`${harmonyMode}-${h.label}`} className="min-w-0 flex-1 rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1.5">
                <div className="h-14 rounded-sm border border-white/10" style={{ backgroundColor: h.hex }} />
                <div className="mt-1.5 truncate text-[10px] text-[#f5f5f7]">{h.label}</div>
                <div className="font-mono text-[9px] text-[#71717a]">{h.hex}</div>
                <button
                  type="button"
                  onClick={() => addToken(`${selectedToken.name} ${h.label}`, h.hex, "support")}
                  className="mt-1.5 w-full rounded border border-white/[0.08] py-1 text-[9px] text-[#a1a1aa] hover:border-white/[0.11] hover:text-white"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#f5f5f7]">Vision Simulation</h3>
            <div className="flex flex-wrap gap-1">
              {CVD_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCvdMode(m.id)}
                  className={`rounded border px-2 py-1 text-[10px] ${
                    cvdMode === m.id
                      ? "border-white/[0.16] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                      : "border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-[#f5f5f7]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#71717a]">
            Linearized sRGB CVD check across your active palette tokens.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {palette.slice(0, 8).map((token, idx) => {
              const simulated = simulateColorBlindness(token.hex, cvdMode);
              return (
                <div key={`${idx}-${token.name}`} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-1.5">
                  <div className="flex h-10 overflow-hidden rounded-sm border border-white/10">
                    <div className="flex-1" style={{ backgroundColor: normalizeHex(token.hex) }} title="Original" />
                    <div className="flex-1" style={{ backgroundColor: simulated }} title={cvdMode} />
                  </div>
                  <div className="mt-1 truncate text-[10px] text-[#f5f5f7]">{token.name}</div>
                  <div className="font-mono text-[9px] text-[#71717a]">{simulated}</div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Full WCAG 2.1 contrast matrix */}
      <section className="rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#f5f5f7]">WCAG 2.1 Contrast Matrix</h3>
            <p className="mt-0.5 text-[11px] text-[#71717a]">
              Rows are backgrounds; columns are foreground text. AA ≥ 4.5:1 · AAA ≥ 7.0:1 · Large ≥ 3.0:1.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-[#a1a1aa]">
            <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1">
              AA {matrix.passingAaPairs}/{matrix.totalDistinctPairs}
            </span>
            <span className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-1">
              AAA {matrix.passingAaaPairs}/{matrix.totalDistinctPairs}
            </span>
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-1 text-[10px]">
            <thead>
              <tr>
                <th className="w-28 px-2 py-1 text-left font-mono text-[9px] uppercase text-[#71717a]">BG \ FG</th>
                {palette.map((col, idx) => (
                  <th key={`h-${idx}`} className="px-2 py-1 text-center font-medium text-[#f5f5f7]">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm border border-white/20" style={{ backgroundColor: normalizeHex(col.hex) }} />
                      <span className="max-w-[80px] truncate">{col.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row, rIdx) => (
                <tr key={`r-${rIdx}`}>
                  <th className="px-2 py-1 text-left font-medium text-[#f5f5f7]">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm border border-white/20" style={{ backgroundColor: row[0]?.bgHex }} />
                      <span className="max-w-[88px] truncate">{row[0]?.bgName}</span>
                    </div>
                  </th>
                  {row.map((cell, cIdx) => {
                    if (cell.sameToken) {
                      return (
                        <td
                          key={`c-${rIdx}-${cIdx}`}
                          className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2 py-2 text-center font-mono text-[9px] text-[#71717a]"
                        >
                          —
                        </td>
                      );
                    }
                    return (
                      <td
                        key={`c-${rIdx}-${cIdx}`}
                        className="rounded border border-white/[0.08] px-2 py-1.5 text-center"
                        style={{ backgroundColor: cell.bgHex, color: cell.fgHex }}
                        title={`${cell.fgName} on ${cell.bgName}: ${cell.ratio.toFixed(2)}:1 (${cell.grade})`}
                      >
                        <div className="font-semibold leading-tight">Aa</div>
                        <div className="font-mono text-[9px] opacity-90">
                          {cell.ratio.toFixed(1)} · {cell.grade === "AA Large" ? "Lg" : cell.grade}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
