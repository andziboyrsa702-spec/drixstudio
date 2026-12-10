/**
 * Soft chroma-key matte for RGBA pixel buffers.
 *
 * Pixels close to the selected key colour become transparent. The blend
 * control defines a smooth transition band around the similarity threshold.
 */
export function applyChromaKeyToRgba(
  pixels: Uint8ClampedArray,
  color: string,
  similarity: number,
  blend: number
): Uint8ClampedArray {
  const hex = color.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(hex) || pixels.length % 4 !== 0) return pixels;

  const keyR = Number.parseInt(hex.slice(0, 2), 16);
  const keyG = Number.parseInt(hex.slice(2, 4), 16);
  const keyB = Number.parseInt(hex.slice(4, 6), 16);
  const threshold = Math.max(15, Math.min(255, (Number.isFinite(similarity) ? similarity : 0.22) * 255));
  const softness = Math.max(1, Math.min(76.5, (Number.isFinite(blend) ? blend : 0.08) * 255));
  const inner = Math.max(0, threshold - softness);
  const outer = Math.min(442, threshold + softness);

  for (let i = 0; i < pixels.length; i += 4) {
    const dr = pixels[i] - keyR;
    const dg = pixels[i + 1] - keyG;
    const db = pixels[i + 2] - keyB;
    const distance = Math.sqrt(dr * dr + dg * dg + db * db);
    const t = Math.max(0, Math.min(1, (distance - inner) / Math.max(1, outer - inner)));
    const matte = t * t * (3 - 2 * t);
    pixels[i + 3] = Math.round(pixels[i + 3] * matte);
  }

  return pixels;
}
