import test from "node:test";
import assert from "node:assert/strict";
import {
  auditLogoReadiness,
  buildContrastMatrix,
  buildTypeScale,
  computeBrandHealthScore,
  contrastRatio,
  DEFAULT_BRAND_IDENTITY,
  diffBrandSnapshots,
  exportBrandBroadcastConfigJson,
  exportBrandCssVariables,
  exportBrandHtmlSpecSheet,
  exportBrandScss,
  exportBrandTailwindV4Theme,
  exportBrandTypeScriptTokens,
  exportBrandW3cDtcgJson,
  extractDominantColorsFromRgba,
  generateColorHarmonies,
  generateTonalScale,
  normalizeHex,
  simulateColorBlindness,
  wcagGrade,
  type BrandKit
} from "../brand-engine.ts";

const sampleKit: BrandKit = {
  id: "kit-1",
  name: "DRIX Broadcast",
  description: "Primary live production identity.",
  status: "approved",
  version: 3,
  project_id: null,
  review_note: "Approved for broadcast.",
  identity: DEFAULT_BRAND_IDENTITY
};

test("normalizeHex expands shorthand and enforces uppercase", () => {
  assert.equal(normalizeHex("#f0a"), "#FF00AA");
  assert.equal(normalizeHex("0e0e0e"), "#0E0E0E");
  assert.equal(normalizeHex("invalid", "#123456"), "#123456");
});

test("contrastRatio and wcagGrade match WCAG 2.1 expectations", () => {
  const bw = contrastRatio("#FFFFFF", "#000000");
  assert.equal(Math.round(bw), 21);
  assert.equal(wcagGrade(bw), "AAA");
  assert.equal(wcagGrade(4.6), "AA");
  assert.equal(wcagGrade(3.2), "AA Large");
  assert.equal(wcagGrade(1.5), "Fail");
});

test("buildContrastMatrix evaluates all distinct palette pairs", () => {
  const matrix = buildContrastMatrix(DEFAULT_BRAND_IDENTITY.palette);
  assert.equal(matrix.rows.length, 4);
  assert.equal(matrix.totalDistinctPairs, 12);
  assert.ok(matrix.passingAaPairs > 0);
});

test("generateTonalScale creates 11 stops from 50 to 950", () => {
  const scale = generateTonalScale("#ED1C2B");
  assert.equal(scale.length, 11);
  assert.equal(scale[0].step, 50);
  assert.equal(scale[10].step, 950);
  assert.ok(scale[0].contrastVsBlack > scale[10].contrastVsBlack);
});

test("generateColorHarmonies returns expected swatch counts", () => {
  assert.equal(generateColorHarmonies("#ED1C2B", "monochromatic").length, 5);
  assert.equal(generateColorHarmonies("#ED1C2B", "analogous").length, 5);
  assert.equal(generateColorHarmonies("#ED1C2B", "complementary").length, 5);
  assert.equal(generateColorHarmonies("#ED1C2B", "triadic").length, 3);
  assert.equal(generateColorHarmonies("#ED1C2B", "split-complementary").length, 3);
});

test("simulateColorBlindness preserves normal mode and shifts red under protanopia", () => {
  assert.equal(simulateColorBlindness("#ED1C2B", "normal"), "#ED1C2B");
  const protan = simulateColorBlindness("#ED1C2B", "protanopia");
  assert.notEqual(protan, "#ED1C2B");
  assert.match(protan, /^#[0-9A-F]{6}$/);
});

test("extractDominantColorsFromRgba detects dominant opaque swatches deterministically", () => {
  // 20 red pixels, 10 dark pixels, 5 transparent pixels
  const data: number[] = [];
  for (let i = 0; i < 20; i++) data.push(237, 28, 43, 255);
  for (let i = 0; i < 10; i++) data.push(14, 14, 14, 255);
  for (let i = 0; i < 5; i++) data.push(0, 255, 0, 0);
  const colors = extractDominantColorsFromRgba(new Uint8ClampedArray(data), 3);
  assert.equal(colors.length, 2);
  assert.match(colors[0], /^#[0-9A-F]{6}$/);
});

test("buildTypeScale generates ordered responsive steps", () => {
  const scale = buildTypeScale(16, 1.25);
  assert.equal(scale.length, 7);
  assert.ok(scale[0].px > scale[1].px);
  assert.ok(scale[1].px > scale[4].px);
  assert.equal(scale[4].role, "body");
  assert.equal(scale[4].px, 16);
});

test("auditLogoReadiness catches small JPEG files and passes crisp PNG", () => {
  const bad = auditLogoReadiness({ width: 180, height: 120, mimeType: "image/jpeg", sizeBytes: 12000 });
  assert.equal(bad.status, "warning");
  assert.equal(bad.aspectRatioLabel, "3:2");

  const good = auditLogoReadiness({ width: 1024, height: 512, mimeType: "image/png", sizeBytes: 180000 });
  assert.equal(good.status, "ready");
  assert.equal(good.score, 100);
  assert.equal(good.aspectRatioLabel, "2:1");
});

test("diffBrandSnapshots surfaces color, typography and broadcast changes", () => {
  const updated = {
    ...DEFAULT_BRAND_IDENTITY,
    accentColor: "#FFFFFF",
    lowerThirdTitle: "STUDIO ONE",
    typography: { ...DEFAULT_BRAND_IDENTITY.typography, heading: "Poppins" }
  };
  const diffs = diffBrandSnapshots(DEFAULT_BRAND_IDENTITY, updated);
  assert.ok(diffs.some((d) => d.category === "Colour" && d.field === "Accent"));
  assert.ok(diffs.some((d) => d.category === "Typography" && d.field === "heading"));
  assert.ok(diffs.some((d) => d.category === "Broadcast" && d.field === "Lower-third title"));
});

test("multi-format exporters produce valid CSS, Tailwind, SCSS, DTCG JSON, TS, Broadcast and HTML", () => {
  const css = exportBrandCssVariables(sampleKit);
  assert.ok(css.includes("--brand-accent: #ED1C2B;"));

  const tw = exportBrandTailwindV4Theme(sampleKit);
  assert.ok(tw.includes("@theme inline"));

  const scss = exportBrandScss(sampleKit);
  assert.ok(scss.includes("$brand-accent: #ED1C2B;"));

  const dtcg = JSON.parse(exportBrandW3cDtcgJson(sampleKit));
  assert.equal(dtcg.color.accent.$value, "#ED1C2B");
  assert.equal(dtcg.color.accent.$type, "color");

  const ts = exportBrandTypeScriptTokens(sampleKit);
  assert.ok(ts.includes("export const brandTokens ="));

  const bc = JSON.parse(exportBrandBroadcastConfigJson(sampleKit));
  assert.equal(bc.schema, "drix-broadcast-identity/v1");

  const html = exportBrandHtmlSpecSheet({ ...sampleKit, name: "<script>DRIX</script>" });
  assert.ok(html.includes("&lt;script&gt;DRIX&lt;/script&gt;"));
  assert.ok(!html.includes("<script>DRIX</script>"));
});

test("computeBrandHealthScore calculates objective readiness score", () => {
  const res = computeBrandHealthScore(sampleKit, 1, 2);
  assert.equal(res.score, 100);
  assert.equal(res.checks.every((c) => c.pass), true);
});
