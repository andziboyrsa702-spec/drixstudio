import {
  contrastRatio,
  hexToRgb,
  normalizeHex,
  type BrandGradient,
  type BrandIdentity,
  type BrandKit
} from "./brand-engine";

export type LabColor = { L: number; a: number; b: number };

export function rgbToLab(r: number, g: number, b: number): LabColor {
  const lin = (v: number) => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  const lr = lin(r);
  const lg = lin(g);
  const lb = lin(b);

  // sRGB D65 -> XYZ
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}

export function hexToLab(hex: string): LabColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToLab(r, g, b);
}

/** Perceptual CIE76 ΔE color distance. <2.3 imperceptible, <10 close, >20 distinct/off-brand. */
export function deltaE76(hexA: string, hexB: string): number {
  const a = hexToLab(hexA);
  const b = hexToLab(hexB);
  const dL = a.L - b.L;
  const da = a.a - b.a;
  const db = a.b - b.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

export type NearestColorMatch = {
  inputHex: string;
  nearestName: string;
  nearestHex: string;
  nearestRole: string;
  deltaE: number;
  compliant: boolean;
  severity: "match" | "close" | "drift" | "off-brand";
};

export function findNearestApprovedColor(
  inputHex: string,
  palette: Array<{ name: string; hex: string; role: string }>
): NearestColorMatch {
  const clean = normalizeHex(inputHex);
  const fallback = palette[0] ?? { name: "Primary", hex: "#FFFFFF", role: "primary" };
  let best = fallback;
  let bestDelta = deltaE76(clean, fallback.hex);

  for (const token of palette.slice(1)) {
    const d = deltaE76(clean, token.hex);
    if (d < bestDelta) {
      bestDelta = d;
      best = token;
    }
  }

  const rounded = Number(bestDelta.toFixed(1));
  const severity: NearestColorMatch["severity"] =
    rounded <= 8 ? "match" : rounded <= 16 ? "close" : rounded <= 28 ? "drift" : "off-brand";

  return {
    inputHex: clean,
    nearestName: best.name,
    nearestHex: normalizeHex(best.hex),
    nearestRole: best.role,
    deltaE: rounded,
    compliant: rounded <= 16,
    severity
  };
}

export function buildGradientCss(gradient: BrandGradient): string {
  const sorted = [...gradient.stops].sort((a, b) => a.position - b.position);
  const stopStr = sorted
    .map((s) => `${normalizeHex(s.hex)} ${Math.max(0, Math.min(100, Math.round(s.position)))}%`)
    .join(", ");
  if (gradient.type === "radial") {
    return `radial-gradient(circle at 50% 50%, ${stopStr})`;
  }
  const angle = ((Math.round(gradient.angle) % 360) + 360) % 360;
  return `linear-gradient(${angle}deg, ${stopStr})`;
}

export function buildGradientSvg(gradient: BrandGradient, width = 800, height = 450): string {
  const sorted = [...gradient.stops].sort((a, b) => a.position - b.position);
  const stopsXml = sorted
    .map(
      (s) =>
        `<stop offset="${Math.max(0, Math.min(100, Math.round(s.position)))}%" stop-color="${normalizeHex(s.hex)}" />`
    )
    .join("");
  const id = `grad-${gradient.id.replace(/[^a-zA-Z0-9_-]/g, "") || "brand"}`;
  if (gradient.type === "radial") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><radialGradient id="${id}" cx="50%" cy="50%" r="70%">${stopsXml}</radialGradient></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
  }
  const rad = ((gradient.angle - 90) * Math.PI) / 180;
  const x1 = Math.round(50 - Math.cos(rad) * 50);
  const y1 = Math.round(50 - Math.sin(rad) * 50);
  const x2 = Math.round(50 + Math.cos(rad) * 50);
  const y2 = Math.round(50 + Math.sin(rad) * 50);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsXml}</linearGradient></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
}

/** Computes a deterministic 64-bit perceptual difference hash (dHash) from a 9x8 grayscale buffer. */
export function computeDHashFromRgba(pixels: ArrayLike<number>, width: number, height: number): string {
  if (width < 2 || height < 2 || pixels.length < width * height * 4) return "";
  const gridW = 9;
  const gridH = 8;
  const luma: number[] = [];

  for (let y = 0; y < gridH; y++) {
    const sy = Math.min(height - 1, Math.floor((y / gridH) * height));
    for (let x = 0; x < gridW; x++) {
      const sx = Math.min(width - 1, Math.floor((x / gridW) * width));
      const idx = (sy * width + sx) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      luma.push(0.299 * r + 0.587 * g + 0.114 * b);
    }
  }

  let hex = "";
  let nibble = 0;
  let bitCount = 0;
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < 8; x++) {
      const bit = luma[y * gridW + x] < luma[y * gridW + x + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      bitCount += 1;
      if (bitCount === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bitCount = 0;
      }
    }
  }
  return hex;
}

export function hammingDistanceHex(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 64;
  let dist = 0;
  for (let i = 0; i < hashA.length; i++) {
    const a = parseInt(hashA[i], 16);
    const b = parseInt(hashB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) return 64;
    let x = a ^ b;
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

export type DuplicateGroup = {
  kind: "exact" | "near";
  key: string;
  assetIds: string[];
  reason: string;
};

export function findDuplicateAssetGroups(
  items: Array<{ id: string; filename: string; sizeBytes: number | null; sha256?: string | null; phash?: string | null }>
): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  const byHash = new Map<string, string[]>();
  const byFilenameSize = new Map<string, string[]>();

  for (const item of items) {
    if (item.sha256) {
      const arr = byHash.get(item.sha256) ?? [];
      arr.push(item.id);
      byHash.set(item.sha256, arr);
    } else if (item.sizeBytes && item.sizeBytes > 0) {
      const key = `${item.filename.toLowerCase().trim()}::${item.sizeBytes}`;
      const arr = byFilenameSize.get(key) ?? [];
      arr.push(item.id);
      byFilenameSize.set(key, arr);
    }
  }

  for (const [sha, ids] of byHash.entries()) {
    if (ids.length > 1) {
      groups.push({ kind: "exact", key: sha.slice(0, 12), assetIds: ids, reason: "Identical file hash (SHA-256)" });
    }
  }
  for (const [key, ids] of byFilenameSize.entries()) {
    if (ids.length > 1) {
      groups.push({ kind: "exact", key, assetIds: ids, reason: "Identical filename & byte size" });
    }
  }

  // Near-duplicate check via dHash (<= 6 bit flips out of 64)
  const seenNear = new Set<string>();
  const hashed = items.filter((it) => it.phash && it.phash.length === 16);
  for (let i = 0; i < hashed.length; i++) {
    for (let j = i + 1; j < hashed.length; j++) {
      const a = hashed[i];
      const b = hashed[j];
      if (a.sha256 && b.sha256 && a.sha256 === b.sha256) continue;
      const dist = hammingDistanceHex(a.phash!, b.phash!);
      if (dist <= 6) {
        const pairKey = [a.id, b.id].sort().join("|");
        if (!seenNear.has(pairKey)) {
          seenNear.add(pairKey);
          groups.push({
            kind: "near",
            key: pairKey,
            assetIds: [a.id, b.id],
            reason: `Visually similar (${dist}/64 bit delta)`
          });
        }
      }
    }
  }

  return groups;
}

export function classifyAssetHeuristic(input: {
  filename: string;
  mimeType: string | null;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
}): { classification: "logo" | "icon" | "photo" | "graphic" | "pattern" | "texture" | "mockup" | "other"; tags: string[] } {
  const name = input.filename.toLowerCase();
  const mime = (input.mimeType ?? "").toLowerCase();
  const w = input.width ?? 0;
  const h = input.height ?? 0;
  const tags: string[] = [];

  if (mime === "image/png" || mime === "image/webp") tags.push("alpha-ready");
  if (w >= 1920 || h >= 1920) tags.push("high-res");
  if (w > 0 && h > 0) {
    if (w === h) tags.push("square");
    else if (w > h * 1.15) tags.push("landscape");
    else if (h > w * 1.15) tags.push("portrait");
  }

  if (/favicon|app[-_ ]?icon|symbol|badge|monogram/.test(name) || (w > 0 && w <= 512 && h === w && input.hasAlpha)) {
    tags.push("mark");
    return { classification: "icon", tags };
  }
  if (/logo|wordmark|lockup|emblem|brand[-_ ]?mark/.test(name)) {
    tags.push("identity");
    return { classification: "logo", tags };
  }
  if (/pattern|grid|tile|repeat/.test(name)) {
    return { classification: "pattern", tags: [...tags, "motif"] };
  }
  if (/grain|texture|paper|noise|foil/.test(name)) {
    return { classification: "texture", tags: [...tags, "surface"] };
  }
  if (/mockup|card|billboard|hoodie|packaging|shirt/.test(name)) {
    return { classification: "mockup", tags: [...tags, "world"] };
  }
  if (/poster|banner|flyer|thumb|cover|slide/.test(name)) {
    return { classification: "graphic", tags: [...tags, "campaign"] };
  }
  if (/^img[_-]|^dsc|^pxl|photo|portrait|studio|camera/.test(name) || (mime === "image/jpeg" && !input.hasAlpha)) {
    return { classification: "photo", tags: [...tags, "photography"] };
  }
  return { classification: input.hasAlpha ? "logo" : "other", tags };
}

export type VoiceComplianceResult = {
  score: number;
  flaggedAvoidTerms: string[];
  matchedKeywords: string[];
  matchedPillars: string[];
  wordCount: number;
  avgWordsPerSentence: number;
  readabilityNote: string;
};

export function analyzeVoiceCompliance(
  copyText: string,
  identity: BrandIdentity
): VoiceComplianceResult {
  const clean = copyText.trim();
  if (!clean) {
    return {
      score: 100,
      flaggedAvoidTerms: [],
      matchedKeywords: [],
      matchedPillars: [],
      wordCount: 0,
      avgWordsPerSentence: 0,
      readabilityNote: "Add headline or caption copy to check brand voice alignment."
    };
  }

  const lower = clean.toLowerCase();
  const splitTerms = (raw: string) =>
    raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

  const avoidList = splitTerms(identity.voice.avoid);
  const keywordList = splitTerms(identity.voice.keywords);
  const pillarNames = (identity.positioning?.pillars ?? []).map((p) => p.title.trim()).filter(Boolean);

  const flaggedAvoidTerms = avoidList.filter((term) => lower.includes(term.toLowerCase()));
  const matchedKeywords = keywordList.filter((term) => lower.includes(term.toLowerCase()));
  const matchedPillars = pillarNames.filter((p) =>
    p
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4)
      .some((w) => lower.includes(w))
  );

  const words = clean.split(/\s+/).filter(Boolean);
  const sentences = clean.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgWordsPerSentence = Number((words.length / Math.max(1, sentences.length)).toFixed(1));

  let score = 88;
  score -= flaggedAvoidTerms.length * 18;
  score += Math.min(12, matchedKeywords.length * 4 + matchedPillars.length * 4);
  if (avgWordsPerSentence > 26) score -= 8;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const readabilityNote =
    avgWordsPerSentence > 26
      ? `Dense copy (${avgWordsPerSentence} words/sentence). Shorten sentences for faster scanability.`
      : avgWordsPerSentence < 4 && words.length > 0
        ? "Short punchy headline cadence — suited for posters, thumbnails & lower-thirds."
        : `Clear rhythm (${avgWordsPerSentence} words/sentence).`;

  return {
    score,
    flaggedAvoidTerms,
    matchedKeywords,
    matchedPillars,
    wordCount: words.length,
    avgWordsPerSentence,
    readabilityNote
  };
}

export type GuardianFinding = {
  id: string;
  pillar: "colour" | "contrast" | "voice" | "asset" | "logo" | "typography" | "layout";
  severity: "critical" | "warning" | "pass";
  title: string;
  detail: string;
  suggestion: string;
  measuredValue?: string;
  targetValue?: string;
  source: "measured" | "vision-ai";
  bbox?: { x: number; y: number; w: number; h: number };
};

export type GuardianEvaluation = {
  overallScore: number;
  pillarScores: {
    colour: number;
    contrast: number;
    voice: number;
    asset: number;
    layout: number;
  };
  colorMatches: NearestColorMatch[];
  voiceResult: VoiceComplianceResult;
  findings: GuardianFinding[];
  corrections: Array<{ label: string; fromHex?: string; toHex?: string; action: string }>;
};

export function evaluateBrandGuardianDeterministic(input: {
  kit: BrandKit;
  extractedHexes: string[];
  width: number;
  height: number;
  mimeType: string | null;
  creativeType: "poster" | "ad" | "thumbnail" | "social" | "presentation" | "other";
  copyText?: string;
}): GuardianEvaluation {
  const { kit, extractedHexes, width, height, creativeType } = input;
  const i = kit.identity;
  const approvedPalette = i.palette.length
    ? i.palette
    : [
        { name: "Primary", hex: i.primaryColor, role: "primary" },
        { name: "Accent", hex: i.accentColor, role: "accent" },
        { name: "Surface", hex: i.surfaceColor, role: "surface" },
        { name: "Text", hex: i.textColor, role: "text" }
      ];

  const colorMatches = extractedHexes.slice(0, 8).map((hex) => findNearestApprovedColor(hex, approvedPalette));
  const avgDelta = colorMatches.length
    ? colorMatches.reduce((sum, m) => sum + m.deltaE, 0) / colorMatches.length
    : 0;
  const offBrandColors = colorMatches.filter((m) => m.severity === "off-brand" || m.severity === "drift");

  const colourScore = colorMatches.length
    ? Math.max(20, Math.min(100, Math.round(100 - Math.max(0, avgDelta - 4) * 2.1 - offBrandColors.length * 6)))
    : 75;

  // Measure strongest vs weakest text/surface readability pairs inside the sampled image
  let bestContrast = 1;
  for (let a = 0; a < extractedHexes.length; a++) {
    for (let b = a + 1; b < extractedHexes.length; b++) {
      const r = contrastRatio(extractedHexes[a], extractedHexes[b]);
      if (r > bestContrast) bestContrast = r;
    }
  }
  const contrastScore = extractedHexes.length >= 2
    ? bestContrast >= 7 ? 100 : bestContrast >= 4.5 ? 88 : bestContrast >= 3 ? 65 : 38
    : 70;

  const voiceResult = analyzeVoiceCompliance(input.copyText ?? "", i);

  // Resolution & format check
  const minEdge = Math.min(width || 0, height || 0);
  const maxEdge = Math.max(width || 0, height || 0);
  let assetScore = 100;
  if (maxEdge < 720) assetScore -= 30;
  else if (maxEdge < 1080) assetScore -= 12;
  if (minEdge === 0) assetScore = 60;

  // Aspect ratio alignment check by creative type
  let layoutScore = 92;
  if (width > 0 && height > 0) {
    const ratio = width / height;
    const expected: Record<typeof creativeType, [number, number]> = {
      thumbnail: [1.65, 1.9],
      presentation: [1.55, 1.9],
      poster: [0.65, 0.88],
      social: [0.52, 1.25],
      ad: [0.52, 1.95],
      other: [0.4, 2.5]
    };
    const [minR, maxR] = expected[creativeType];
    if (ratio < minR || ratio > maxR) layoutScore = 62;
  }

  const findings: GuardianFinding[] = [];
  const corrections: GuardianEvaluation["corrections"] = [];

  if (offBrandColors.length > 0) {
    findings.push({
      id: "color-drift",
      pillar: "colour",
      severity: offBrandColors.length >= 2 ? "critical" : "warning",
      title: `${offBrandColors.length} off-brand colour(s) detected`,
      detail: `Average perceptual distance ΔE is ${avgDelta.toFixed(1)} against ${kit.name}'s approved palette.`,
      suggestion: `Snap drifted tones to nearest approved tokens: ${offBrandColors.slice(0, 3).map((m) => `${m.inputHex} → ${m.nearestHex} (${m.nearestName})`).join(", ")}.`,
      measuredValue: `ΔE ${avgDelta.toFixed(1)}`,
      targetValue: "ΔE ≤ 16",
      source: "measured"
    });
    for (const m of offBrandColors.slice(0, 4)) {
      corrections.push({
        label: `Snap ${m.inputHex} → ${m.nearestName} (${m.nearestHex})`,
        fromHex: m.inputHex,
        toHex: m.nearestHex,
        action: "Replace colour token in source artwork"
      });
    }
  } else if (colorMatches.length > 0) {
    findings.push({
      id: "color-pass",
      pillar: "colour",
      severity: "pass",
      title: "Colour palette matches approved brand tokens",
      detail: `All ${colorMatches.length} dominant sampled tones sit within acceptable ΔE range (avg ${avgDelta.toFixed(1)}).`,
      suggestion: "Maintain current tonal balance.",
      measuredValue: `ΔE ${avgDelta.toFixed(1)}`,
      targetValue: "ΔE ≤ 16",
      source: "measured"
    });
  }

  findings.push({
    id: "contrast-check",
    pillar: "contrast",
    severity: bestContrast >= 4.5 ? "pass" : bestContrast >= 3 ? "warning" : "critical",
    title: bestContrast >= 4.5 ? "Strong foreground/background contrast" : "Low visual contrast detected",
    detail: `Highest sampled luminance pair measures ${bestContrast.toFixed(2)}:1.`,
    suggestion: bestContrast >= 4.5 ? "Readability passes WCAG AA baseline." : "Increase text/background luminance separation to at least 4.5:1.",
    measuredValue: `${bestContrast.toFixed(2)}:1`,
    targetValue: "≥ 4.5:1",
    source: "measured"
  });

  if (voiceResult.flaggedAvoidTerms.length > 0) {
    findings.push({
      id: "voice-avoid",
      pillar: "voice",
      severity: "critical",
      title: `Copy contains ${voiceResult.flaggedAvoidTerms.length} restricted phrase(s)`,
      detail: `Avoid list match: ${voiceResult.flaggedAvoidTerms.join(", ")}.`,
      suggestion: `Rewrite using approved brand tone (${i.voice.tone}) and keywords (${i.voice.keywords}).`,
      measuredValue: `${voiceResult.flaggedAvoidTerms.length} flagged`,
      targetValue: "0 restricted terms",
      source: "measured"
    });
    corrections.push({
      label: `Remove restricted terms: ${voiceResult.flaggedAvoidTerms.join(", ")}`,
      action: "Rewrite headline/caption to align with approved brand voice"
    });
  } else if (voiceResult.wordCount > 0) {
    findings.push({
      id: "voice-pass",
      pillar: "voice",
      severity: "pass",
      title: "Copy passes restricted-phrase check",
      detail: voiceResult.readabilityNote,
      suggestion: "Continue reinforcing positioning pillars in future assets.",
      measuredValue: `${voiceResult.score}/100`,
      targetValue: "≥ 80/100",
      source: "measured"
    });
  }

  findings.push({
    id: "asset-res",
    pillar: "asset",
    severity: maxEdge >= 1080 ? "pass" : maxEdge >= 720 ? "warning" : "critical",
    title: maxEdge >= 1080 ? "Output resolution is production-ready" : "Resolution below recommended broadcast/print spec",
    detail: width > 0 ? `Uploaded asset measures ${width} × ${height} px.` : "Asset dimensions could not be read.",
    suggestion: maxEdge >= 1080 ? "Meets HD digital delivery threshold." : "Re-export at ≥ 1080px on the long edge.",
    measuredValue: width > 0 ? `${width}×${height}` : "Unknown",
    targetValue: "≥ 1080px",
    source: "measured"
  });

  if (layoutScore < 80) {
    findings.push({
      id: "layout-ratio",
      pillar: "layout",
      severity: "warning",
      title: `Aspect ratio may clip on ${creativeType} placement`,
      detail: `Current proportion is ${(width / Math.max(1, height)).toFixed(2)}:1.`,
      suggestion: `Reframe canvas inside Graphics Studio to standard ${creativeType} dimensions.`,
      measuredValue: `${(width / Math.max(1, height)).toFixed(2)}:1`,
      source: "measured"
    });
  }

  const overallScore = Math.round(
    colourScore * 0.34 +
      contrastScore * 0.22 +
      voiceResult.score * 0.16 +
      assetScore * 0.14 +
      layoutScore * 0.14
  );

  return {
    overallScore,
    pillarScores: {
      colour: colourScore,
      contrast: contrastScore,
      voice: voiceResult.score,
      asset: assetScore,
      layout: layoutScore
    },
    colorMatches,
    voiceResult,
    findings,
    corrections
  };
}
