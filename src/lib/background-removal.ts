/**
 * DRIX STUDIO — Real Pixel-Level Background Removal & Smart Keying Engine
 * Supports:
 * 1. Smart Auto Background Removal (samples frame perimeter clusters to remove solid/studio walls without green screen)
 * 2. Pro Chroma Key (green/blue/custom key color with smooth feather ramp & spill suppression)
 * 3. One-click Photo/Logo Background Removal (returns true transparent PNG Data URL)
 */

export type BackgroundRemovalMode = "off" | "chroma" | "smart-auto" | "luma";

export type BackgroundRemovalConfig = {
  mode: BackgroundRemovalMode;
  keyColor: string;         // hex e.g. "#00b140"
  sensitivity: number;      // 0.05..0.75 (tolerance radius)
  smoothness: number;       // 0.02..0.35 (edge feathering ramp)
  spillSuppression: number; // 0..1 (neutralize green/blue halo on subject edges)
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || "#00b140").replace("#", "");
  if (clean.length !== 6) return [0, 177, 64];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0
  ];
}

/**
 * Samples border pixels around the image perimeter to find dominant background color seeds.
 * Returns up to 4 representative RGB seeds so unevenly lit studio backdrops remove cleanly.
 */
function samplePerimeterSeeds(data: Uint8ClampedArray, width: number, height: number): Array<[number, number, number]> {
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(4, Math.floor(width / 24));
  const stepY = Math.max(4, Math.floor(height / 18));

  const pushPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] > 200) {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };

  for (let x = 2; x < width - 2; x += stepX) {
    pushPixel(x, 2);
    pushPixel(x, Math.min(height - 3, 6));
  }
  for (let y = 4; y < Math.floor(height * 0.72); y += stepY) {
    pushPixel(2, y);
    pushPixel(width - 3, y);
  }
  if (!samples.length) return [[20, 24, 30]];

  // Simple greedy quantization into up to 4 perimeter backdrop clusters
  const clusters: Array<{ r: number; g: number; b: number; count: number }> = [];
  for (const [r, g, b] of samples) {
    let matched = false;
    for (const c of clusters) {
      const dist = Math.hypot(r - c.r / c.count, g - c.g / c.count, b - c.b / c.count);
      if (dist < 42) {
        c.r += r;
        c.g += g;
        c.b += b;
        c.count++;
        matched = true;
        break;
      }
    }
    if (!matched && clusters.length < 6) {
      clusters.push({ r, g, b, count: 1 });
    }
  }

  clusters.sort((a, b) => b.count - a.count);
  return clusters.slice(0, 3).map(c => [
    Math.round(c.r / c.count),
    Math.round(c.g / c.count),
    Math.round(c.b / c.count)
  ]);
}

/**
 * Applies smooth alpha keying in-place to an ImageData buffer.
 * Transparent background pixels have alpha reduced smoothly to 0 (preserving foreground subject).
 */
export function applyBackgroundRemovalToImageData(
  imgData: ImageData,
  config: BackgroundRemovalConfig
): ImageData {
  if (config.mode === "off") return imgData;
  const { data, width, height } = imgData;

  // Adobe Luma Key: cleanly removes dark blacks (or bright whites when keyColor is light)
  if (config.mode === "luma") {
    const [kr, kg, kb] = parseHexRgb(config.keyColor || "#000000");
    const keyDark = 0.299 * kr + 0.587 * kg + 0.114 * kb < 128;
    const threshold = Math.max(10, Math.min(230, config.sensitivity * 255));
    const feather = Math.max(8, Math.min(100, config.smoothness * 255));
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const dist = keyDark ? lum : 255 - lum;
      if (dist <= threshold) {
        data[i + 3] = 0;
      } else if (dist < threshold + feather) {
        const alphaFactor = (dist - threshold) / feather;
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
      }
    }
    return imgData;
  }

  const seeds: Array<[number, number, number]> =
    config.mode === "smart-auto"
      ? samplePerimeterSeeds(data, width, height)
      : [parseHexRgb(config.keyColor)];

  const maxDist = Math.max(14, Math.min(220, config.sensitivity * 255));
  const feather = Math.max(6, Math.min(110, config.smoothness * 255));
  const spill = Math.max(0, Math.min(1, config.spillSuppression));
  const isGreenKey =
    config.mode === "chroma" && seeds[0][1] > seeds[0][0] + 25 && seeds[0][1] > seeds[0][2] + 25;
  const isBlueKey =
    config.mode === "chroma" && seeds[0][2] > seeds[0][0] + 25 && seeds[0][2] > seeds[0][1] + 25;

  const cx = width * 0.5;
  const cy = height * 0.56;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      let minDist = 999;
      for (let s = 0; s < seeds.length; s++) {
        const dr = r - seeds[s][0];
        const dg = g - seeds[s][1];
        const db = b - seeds[s][2];
        // Perceptually weighted Euclidean RGB distance
        const d = Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.73;
        if (d < minDist) minDist = d;
      }

      // In Smart Auto mode, gently protect central subject interior so faces/clothing aren't punched out
      let effectiveMax = maxDist;
      if (config.mode === "smart-auto") {
        const nx = (x - cx) / (width * 0.48);
        const ny = (y - cy) / (height * 0.48);
        const radial = Math.sqrt(nx * nx + ny * ny);
        if (radial < 0.72) {
          effectiveMax = maxDist * (0.62 + 0.38 * (radial / 0.72));
        }
      }

      if (minDist <= effectiveMax) {
        data[i + 3] = 0;
      } else if (minDist < effectiveMax + feather) {
        const t = (minDist - effectiveMax) / feather;
        data[i + 3] = Math.round(data[i + 3] * t * t * (3 - 2 * t));
        if (spill > 0) {
          if (isGreenKey && g > Math.max(r, b)) {
            const avg = (r + b) * 0.5;
            data[i + 1] = Math.round(g - (g - avg) * spill * (1 - t * 0.5));
          } else if (isBlueKey && b > Math.max(r, g)) {
            const avg = (r + g) * 0.5;
            data[i + 2] = Math.round(b - (b - avg) * spill * (1 - t * 0.5));
          }
        }
      } else if (spill > 0) {
        if (isGreenKey && g > Math.max(r, b) + 12) {
          const avg = (r + b) * 0.5;
          data[i + 1] = Math.round(g - (g - avg) * spill * 0.45);
        } else if (isBlueKey && b > Math.max(r, g) + 12) {
          const avg = (r + g) * 0.5;
          data[i + 2] = Math.round(b - (b - avg) * spill * 0.45);
        }
      }
    }
  }
  return imgData;
}

/** One-click browser photo background remover (used in DRIX Live Studio & Brand Vault). */
export async function removeImageBackgroundToPng(
  imageSrc: string,
  options?: { sensitivity?: number; smoothness?: number; mode?: "smart-auto" | "chroma"; keyColor?: string }
): Promise<string> {
  if (typeof document === "undefined") return imageSrc;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not load image for background removal."));
    el.src = imageSrc;
  });
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return imageSrc;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  applyBackgroundRemovalToImageData(imgData, {
    mode: options?.mode ?? "smart-auto",
    keyColor: options?.keyColor ?? "#00b140",
    sensitivity: options?.sensitivity ?? 0.24,
    smoothness: options?.smoothness ?? 0.12,
    spillSuppression: 0.6
  });
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL("image/png");
}
