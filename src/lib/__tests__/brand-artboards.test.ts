import test from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_ARTBOARD_SPECS,
  BRAND_PATTERN_CATALOG,
  buildBrandArtboardSvg,
  buildBrandPatternSvg,
  CURATED_FONT_PAIRINGS,
  getBrandMonogram,
  patternSvgToCssDataUri
} from "../brand-artboards.ts";
import { DEFAULT_BRAND_IDENTITY, type BrandKit } from "../brand-engine.ts";

const sampleKit: BrandKit = {
  id: "kit-art-1",
  name: "Apex Broadcast",
  description: "Global broadcast visual identity.",
  status: "approved",
  version: 2,
  project_id: null,
  review_note: "",
  identity: DEFAULT_BRAND_IDENTITY
};

test("getBrandMonogram builds uppercase 2-letter marks", () => {
  assert.equal(getBrandMonogram("Apex Broadcast"), "AB");
  assert.equal(getBrandMonogram("Drix"), "DR");
  assert.equal(getBrandMonogram(""), "DX");
});

test("buildBrandPatternSvg generates valid SVG for every catalog pattern", () => {
  for (const item of BRAND_PATTERN_CATALOG) {
    const svg = buildBrandPatternSvg({
      kind: item.id,
      foregroundHex: "#FFFFFF",
      backgroundHex: "#0E0E0E",
      cellSize: 48,
      strokeWidth: 1.5,
      angleDeg: 30,
      opacity: 0.35
    });
    assert.ok(svg.startsWith("<svg"));
    assert.ok(svg.includes(`id="drix-pat-${item.id}"`));
    assert.ok(svg.includes('patternTransform="rotate(30)"'));
  }
});

test("patternSvgToCssDataUri returns valid CSS url() data URI", () => {
  const uri = patternSvgToCssDataUri({
    kind: "swiss-grid",
    foregroundHex: "#ED1C2B",
    backgroundHex: "#0E0E0E",
    cellSize: 40,
    strokeWidth: 1,
    angleDeg: 0,
    opacity: 0.25
  });
  assert.ok(uri.startsWith('url("data:image/svg+xml,'));
  assert.ok(uri.endsWith('")'));
});

test("buildBrandArtboardSvg renders every artboard and escapes unsafe characters", () => {
  const unsafeKit: BrandKit = { ...sampleKit, name: "<Apex> & Co" };
  for (const spec of BRAND_ARTBOARD_SPECS) {
    const svg = buildBrandArtboardSvg(spec.id, unsafeKit, { showGrid: true, showCropMarks: true });
    assert.ok(svg.includes(`width="${spec.exportWidth}"`));
    assert.ok(svg.includes(`height="${spec.exportHeight}"`));
    assert.ok(!svg.includes("<Apex>"));
    assert.ok(!svg.includes("&LT;"));
    assert.ok(svg.includes("&lt;Apex&gt;") || svg.includes("&lt;APEX&gt;"));
  }
});

test("CURATED_FONT_PAIRINGS includes real heading/body/caption triplets", () => {
  assert.ok(CURATED_FONT_PAIRINGS.length >= 6);
  for (const p of CURATED_FONT_PAIRINGS) {
    assert.ok(p.heading.length > 0 && p.body.length > 0 && p.caption.length > 0);
  }
});
