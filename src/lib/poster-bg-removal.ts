/**
 * DRIX STUDIO — Client-Side Subject Background Removal (Zero Dependencies)
 * Performs edge-seeded 8-way flood-fill with perceptual RGB distance and soft
 * alpha feathering on an offscreen canvas so subjects cut out cleanly over
 * magazine mastheads, comic bursts, and aura gradients — all locally in Chrome.
 */

export type BgRemovalOptions = {
  /** Color distance threshold (8–120). Higher removes more varied backdrops. */
  tolerance?: number;
  /** Soft edge feather width (0–32) to prevent jagged halos. */
  softness?: number;
  /** Optional explicit backdrop color [r,g,b]; auto-samples image borders when omitted. */
  targetColor?: [number, number, number];
};

function sampleBorderMedianColor(data: Uint8ClampedArray, width: number, height: number): [number, number, number] {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));

  const push = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] < 20) return;
    rs.push(data[i]);
    gs.push(data[i + 1]);
    bs.push(data[i + 2]);
  };

  for (let x = 0; x < width; x += stepX) {
    push(x, 0);
    push(x, Math.max(0, height - 1));
  }
  for (let y = 0; y < height; y += stepY) {
    push(0, y);
    push(Math.max(0, width - 1), y);
  }
  if (rs.length === 0) return [255, 255, 255];

  const median = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  return [median(rs), median(gs), median(bs)];
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted Euclidean distance approximates human visual sensitivity
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

export async function removePhotoBackground(
  imageSrc: string,
  options: BgRemovalOptions = {}
): Promise<string> {
  const tolerance = Math.max(6, Math.min(120, options.tolerance ?? 34));
  const softness = Math.max(0, Math.min(40, options.softness ?? 14));
  const maxDist = tolerance + softness;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not load image for background removal."));
    el.src = imageSrc;
  });

  // Cap processing resolution for fast, responsive browser execution
  const MAX_DIM = 1100;
  const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || 800) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const [tr, tg, tb] = options.targetColor ?? sampleBorderMedianColor(data, width, height);

  // BFS flood-fill starting from all border pixels so enclosed interior colors stay solid
  const total = width * height;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    visited[p] = 1;
    const idx = p * 4;
    const d = colorDist(data[idx], data[idx + 1], data[idx + 2], tr, tg, tb);
    if (d <= maxDist) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    tryEnqueue(x + 1, y);
    tryEnqueue(x - 1, y);
    tryEnqueue(x, y + 1);
    tryEnqueue(x, y - 1);
    tryEnqueue(x + 1, y + 1);
    tryEnqueue(x - 1, y - 1);
    tryEnqueue(x + 1, y - 1);
    tryEnqueue(x - 1, y + 1);
  }

  // Apply crisp transparent mask with soft ramp on edge pixels
  for (let p = 0; p < total; p++) {
    if (!isBg[p]) continue;
    const idx = p * 4;
    const d = colorDist(data[idx], data[idx + 1], data[idx + 2], tr, tg, tb);
    if (d <= tolerance) {
      data[idx + 3] = 0;
    } else if (softness > 0) {
      const k = (d - tolerance) / softness;
      data[idx + 3] = Math.round(data[idx + 3] * Math.min(1, Math.max(0, k)));
    }
  }

  // Light 1px alpha feather on subject edge pixels touching removed background
  const alphaCopy = new Uint8Array(total);
  for (let p = 0; p < total; p++) alphaCopy[p] = data[p * 4 + 3];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (isBg[p] || alphaCopy[p] === 0) continue;
      let bgNeighbors = 0;
      if (alphaCopy[p - 1] === 0) bgNeighbors++;
      if (alphaCopy[p + 1] === 0) bgNeighbors++;
      if (alphaCopy[p - width] === 0) bgNeighbors++;
      if (alphaCopy[p + width] === 0) bgNeighbors++;
      if (bgNeighbors > 0) {
        data[p * 4 + 3] = Math.round(alphaCopy[p] * (bgNeighbors >= 3 ? 0.55 : 0.8));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}
