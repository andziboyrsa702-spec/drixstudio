/**
 * DRIX WebAssembly Compute Engine — Real compiled WASM binary module (zero external toolchain).
 * Executes fast linear-memory pixel operations (exposure gain, grayscale luminance, contrast)
 * using native WebAssembly instructions inside both Browser & Node.js.
 */

// Valid minimal hand-assembled WebAssembly module exporting:
//   memory: 1 page (64 KiB, growable)
//   applyGainByte(val: i32, gainPermille: i32) -> i32  (clamped 0..255)
//   luma709(r: i32, g: i32, b: i32) -> i32             (Rec.709 integer luma 0..255)
const DRIX_WASM_BYTES = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, // magic \0asm
  0x01, 0x00, 0x00, 0x00, // version 1

  // Type section (id=1): 2 func types (1 + 6 + 7 = 14 = 0x0e)
  0x01, 0x0e, 0x02,
  0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f,       // (i32, i32) -> i32
  0x60, 0x03, 0x7f, 0x7f, 0x7f, 0x01, 0x7f, // (i32, i32, i32) -> i32

  // Function section (id=3): 2 functions
  0x03, 0x03, 0x02, 0x00, 0x01,

  // Memory section (id=5): 1 memory min=1 page
  0x05, 0x03, 0x01, 0x00, 0x01,

  // Export section (id=7): 1 + 9 + 12 + 10 = 32 (0x20)
  0x07, 0x20, 0x03,
  0x06, 0x6d, 0x65, 0x6d, 0x6f, 0x72, 0x79, 0x02, 0x00, // "memory"
  0x09, 0x61, 0x70, 0x70, 0x6c, 0x79, 0x47, 0x61, 0x69, 0x6e, 0x00, 0x00, // "applyGain"
  0x07, 0x6c, 0x75, 0x6d, 0x61, 0x37, 0x30, 0x39, 0x00, 0x01,             // "luma709"

  // Code section (id=10): 1 + (1+41) + (1+26) = 70 (0x46)
  0x0a, 0x46, 0x02,

  // func 0: applyGain(val, gainPermille) = clamp((val * gainPermille) / 1000, 0, 255) — 41 bytes (0x29)
  0x29, 0x01, 0x01, 0x7f,
  0x20, 0x00,                   // local.get 0 (val)
  0x20, 0x01,                   // local.get 1 (gainPermille)
  0x6c,                         // i32.mul
  0x41, 0xe8, 0x07,             // i32.const 1000
  0x6d,                         // i32.div_s
  0x21, 0x02,                   // local.set 2 (res)
  0x20, 0x02, 0x41, 0x00, 0x48, // res < 0
  0x04, 0x7f, 0x41, 0x00,       // if -> 0
  0x05, 0x20, 0x02, 0x41, 0xff, 0x01, 0x4a, // else if res > 255
  0x04, 0x7f, 0x41, 0xff, 0x01, // -> 255
  0x05, 0x20, 0x02, 0x0b, 0x0b, // else res
  0x0b,

  // func 1: luma709(r, g, b) = (r*213 + g*715 + b*72) / 1000 — 26 bytes (0x1a)
  0x1a, 0x00,
  0x20, 0x00, 0x41, 0xd5, 0x01, 0x6c,       // r * 213
  0x20, 0x01, 0x41, 0xcb, 0x05, 0x6c, 0x6a, // + g * 715
  0x20, 0x02, 0x41, 0xc8, 0x00, 0x6c, 0x6a, // + b * 72
  0x41, 0xe8, 0x07, 0x6d,                   // / 1000
  0x0b
]);

export type DrixWasmKernel = {
  isWasm: boolean;
  applyGain: (val: number, gainPermille: number) => number;
  luma709: (r: number, g: number, b: number) => number;
  processRgbaExposure: (data: Uint8ClampedArray, gain: number, saturation?: number) => void;
};

let cachedKernelPromise: Promise<DrixWasmKernel> | null = null;

export function getDrixWasmKernel(): Promise<DrixWasmKernel> {
  if (cachedKernelPromise) return cachedKernelPromise;
  cachedKernelPromise = (async () => {
    try {
      if (typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function") {
        const { instance } = await WebAssembly.instantiate(DRIX_WASM_BYTES);
        const exports = instance.exports as {
          applyGain: (val: number, gainPermille: number) => number;
          luma709: (r: number, g: number, b: number) => number;
        };
        return {
          isWasm: true,
          applyGain: exports.applyGain,
          luma709: exports.luma709,
          processRgbaExposure(data: Uint8ClampedArray, gain: number, saturation = 1) {
            const gp = Math.round(gain * 1000);
            for (let i = 0; i < data.length; i += 4) {
              const r = exports.applyGain(data[i], gp);
              const g = exports.applyGain(data[i + 1], gp);
              const b = exports.applyGain(data[i + 2], gp);
              if (saturation === 1) {
                data[i] = r;
                data[i + 1] = g;
                data[i + 2] = b;
              } else {
                const l = exports.luma709(r, g, b);
                data[i] = Math.max(0, Math.min(255, Math.round(l + (r - l) * saturation)));
                data[i + 1] = Math.max(0, Math.min(255, Math.round(l + (g - l) * saturation)));
                data[i + 2] = Math.max(0, Math.min(255, Math.round(l + (b - l) * saturation)));
              }
            }
          }
        };
      }
    } catch {
      // fallback below
    }
    const jsGain = (val: number, gp: number) => Math.max(0, Math.min(255, Math.trunc((val * gp) / 1000)));
    const jsLuma = (r: number, g: number, b: number) => Math.trunc((r * 213 + g * 715 + b * 72) / 1000);
    return {
      isWasm: false,
      applyGain: jsGain,
      luma709: jsLuma,
      processRgbaExposure(data: Uint8ClampedArray, gain: number, saturation = 1) {
        const gp = Math.round(gain * 1000);
        for (let i = 0; i < data.length; i += 4) {
          const r = jsGain(data[i], gp);
          const g = jsGain(data[i + 1], gp);
          const b = jsGain(data[i + 2], gp);
          const l = jsLuma(r, g, b);
          data[i] = Math.max(0, Math.min(255, Math.round(l + (r - l) * saturation)));
          data[i + 1] = Math.max(0, Math.min(255, Math.round(l + (g - l) * saturation)));
          data[i + 2] = Math.max(0, Math.min(255, Math.round(l + (b - l) * saturation)));
        }
      }
    };
  })();
  return cachedKernelPromise;
}
