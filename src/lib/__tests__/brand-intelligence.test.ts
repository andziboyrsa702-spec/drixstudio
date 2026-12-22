import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeVoiceCompliance,
  buildGradientCss,
  buildGradientSvg,
  classifyAssetHeuristic,
  computeDHashFromRgba,
  deltaE76,
  evaluateBrandGuardianDeterministic,
  findDuplicateAssetGroups,
  findNearestApprovedColor,
  hammingDistanceHex
} from "../brand-intelligence.ts";
import { DEFAULT_BRAND_IDENTITY, type BrandKit } from "../brand-engine.ts";

const sampleKit: BrandKit = {
  id: "kit-intel-1",
  name: "DRIX Test",
  description: "Precision broadcast system.",
  status: "approved",
  version: 2,
  project_id: null,
  review_note: "",
  identity: DEFAULT_BRAND_IDENTITY
};

test("deltaE76 is zero for identical colors and large for opposites", () => {
  assert.equal(deltaE76("#ED1C2B", "#ED1C2B"), 0);
  assert.ok(deltaE76("#000000", "#FFFFFF") > 90);
});

test("findNearestApprovedColor snaps near-red to approved accent", () => {
  const match = findNearestApprovedColor("#E62230", DEFAULT_BRAND_IDENTITY.palette);
  assert.equal(match.nearestRole, "accent");
  assert.equal(match.compliant, true);
});

test("buildGradientCss and buildGradientSvg generate valid linear and radial outputs", () => {
  const g = DEFAULT_BRAND_IDENTITY.gradients![0];
  assert.ok(buildGradientCss(g).includes("linear-gradient(135deg"));
  assert.ok(buildGradientSvg(g).includes("<linearGradient"));
  const radial = { ...g, type: "radial" as const };
  assert.ok(buildGradientCss(radial).includes("radial-gradient"));
  assert.ok(buildGradientSvg(radial).includes("<radialGradient"));
});

test("computeDHashFromRgba and findDuplicateAssetGroups catch exact and near duplicates", () => {
  const makeGradientPixels = (shift: number) => {
    const arr = new Uint8ClampedArray(18 * 16 * 4);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 18; x++) {
        const idx = (y * 18 + x) * 4;
        const v = Math.max(0, Math.min(255, x * 14 + shift));
        arr[idx] = v;
        arr[idx + 1] = v;
        arr[idx + 2] = v;
        arr[idx + 3] = 255;
      }
    }
    return arr;
  };
  const h1 = computeDHashFromRgba(makeGradientPixels(0), 18, 16);
  const h2 = computeDHashFromRgba(makeGradientPixels(2), 18, 16);
  assert.equal(h1.length, 16);
  assert.equal(hammingDistanceHex(h1, h2), 0);

  const dupes = findDuplicateAssetGroups([
    { id: "a", filename: "logo.png", sizeBytes: 1200, sha256: "abc", phash: h1 },
    { id: "b", filename: "logo-copy.png", sizeBytes: 1200, sha256: "abc", phash: h1 },
    { id: "c", filename: "logo-v2.png", sizeBytes: 1300, sha256: "xyz", phash: h2 }
  ]);
  assert.ok(dupes.some((d) => d.kind === "exact"));
  assert.ok(dupes.some((d) => d.kind === "near"));
});

test("classifyAssetHeuristic distinguishes logos, icons and photos", () => {
  assert.equal(classifyAssetHeuristic({ filename: "primary-logo.png", mimeType: "image/png", hasAlpha: true }).classification, "logo");
  assert.equal(classifyAssetHeuristic({ filename: "app-icon.png", mimeType: "image/png", width: 256, height: 256, hasAlpha: true }).classification, "icon");
  assert.equal(classifyAssetHeuristic({ filename: "IMG_9633.jpeg", mimeType: "image/jpeg", width: 2400, height: 3600, hasAlpha: false }).classification, "photo");
});

test("analyzeVoiceCompliance flags avoid phrases and rewards brand keywords", () => {
  const bad = analyzeVoiceCompliance("Unclear jargon and exaggerated claims everywhere.", DEFAULT_BRAND_IDENTITY);
  assert.equal(bad.flaggedAvoidTerms.length, 2);
  assert.ok(bad.score < 70);

  const good = analyzeVoiceCompliance("Precise, modern craft built for clarity.", DEFAULT_BRAND_IDENTITY);
  assert.equal(good.flaggedAvoidTerms.length, 0);
  assert.ok(good.score >= 90);
});

test("evaluateBrandGuardianDeterministic scores compliant vs off-brand assets honestly", () => {
  const pass = evaluateBrandGuardianDeterministic({
    kit: sampleKit,
    extractedHexes: ["#0E0E0E", "#FFFFFF", "#ED1C2B"],
    width: 1920,
    height: 1080,
    mimeType: "image/png",
    creativeType: "thumbnail",
    copyText: "Precise, modern broadcast graphics."
  });
  assert.ok(pass.overallScore >= 85);

  const fail = evaluateBrandGuardianDeterministic({
    kit: sampleKit,
    extractedHexes: ["#00FF88", "#00EE77"],
    width: 400,
    height: 800,
    mimeType: "image/jpeg",
    creativeType: "thumbnail",
    copyText: "Unclear jargon and exaggerated claims."
  });
  assert.ok(fail.overallScore < 65);
  assert.ok(fail.corrections.length >= 2);
});
