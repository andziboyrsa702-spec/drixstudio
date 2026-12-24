/**
 * DRIX Animation Engine — Keyframes, Easing Curves, Cubic-Bezier Solver,
 * Motion Paths (linear / quadratic / cubic Bézier / circular arc / polyline)
 * and Transition Evaluators.
 */

import type { DrixAnimationTrack, DrixKeyframe } from "./template-document";

export type EasingName =
  | "linear"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | "spring"
  | "back-out"
  | "expo-out"
  | "bounce-out"
  | "step-start"
  | "step-end"
  | `cubic-bezier(${string})`;

export type MotionPath =
  | { kind: "line"; from: { x: number; y: number }; to: { x: number; y: number } }
  | { kind: "quad-bezier"; p0: { x: number; y: number }; p1: { x: number; y: number }; p2: { x: number; y: number } }
  | { kind: "cubic-bezier"; p0: { x: number; y: number }; p1: { x: number; y: number }; p2: { x: number; y: number }; p3: { x: number; y: number } }
  | { kind: "arc"; cx: number; cy: number; radius: number; startAngleDeg: number; endAngleDeg: number }
  | { kind: "polyline"; points: Array<{ x: number; y: number }> };

export type TimingControl = {
  delaySec?: number;
  durationSec: number;
  playbackRate?: number;
  direction?: "normal" | "reverse" | "alternate";
  loopCount?: number; // 1, 2, ... or Infinity
};

export type DrixTransitionKind =
  | "none"
  | "fade"
  | "dissolve"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "zoom"
  | "wipe-left"
  | "wipe-right"
  | "curtain"
  | "iris";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Accurate Newton-Raphson solver for CSS cubic-bezier(x1, y1, x2, y2). */
export function solveCubicBezier(x: number, x1: number, y1: number, x2: number, y2: number): number {
  const tTarget = clamp01(x);
  if (tTarget === 0 || tTarget === 1) return tTarget;

  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  let t = tTarget;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(t) - tTarget;
    const dx = sampleDX(t);
    if (Math.abs(err) < 1e-5 || Math.abs(dx) < 1e-6) break;
    t = clamp01(t - err / dx);
  }
  return sampleY(t);
}

export function evaluateEasing(progress: number, easing: EasingName = "linear"): number {
  let t = clamp01(progress);
  if (easing === "linear") return t;
  if (easing === "step-start") return t > 0 ? 1 : 0;
  if (easing === "step-end") return t >= 1 ? 1 : 0;
  if (easing === "ease-in") return t * t * t;
  if (easing === "ease-out") return 1 - Math.pow(1 - t, 3);
  if (easing === "ease-in-out") return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  if (easing === "expo-out") return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  if (easing === "back-out") {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  if (easing === "spring") {
    return 1 - Math.exp(-6 * t) * Math.cos(t * Math.PI * 3.5);
  }
  if (easing === "bounce-out") {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }
  const bezier = easing.match(/^cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)$/);
  if (bezier) {
    return solveCubicBezier(t, Number(bezier[1]), Number(bezier[2]), Number(bezier[3]), Number(bezier[4]));
  }
  return t;
}

/** Resolves effective normalized playback progress considering delay, rate, loops & direction. */
export function resolveTimedProgress(timeSec: number, timing: TimingControl): { active: boolean; progress: number; iteration: number } {
  const delay = timing.delaySec ?? 0;
  const dur = Math.max(0.001, timing.durationSec);
  const rate = timing.playbackRate ?? 1;
  const loops = timing.loopCount ?? 1;
  const local = (timeSec - delay) * rate;
  if (local < 0) return { active: false, progress: 0, iteration: 0 };

  const rawIter = local / dur;
  if (loops !== Infinity && rawIter >= loops) {
    const lastOdd = loops % 2 === 1;
    const p = timing.direction === "reverse" ? 0 : timing.direction === "alternate" && !lastOdd ? 0 : 1;
    return { active: true, progress: p, iteration: Math.max(0, loops - 1) };
  }

  const iteration = Math.floor(rawIter);
  let p = rawIter - iteration;
  if (timing.direction === "reverse") p = 1 - p;
  else if (timing.direction === "alternate" && iteration % 2 === 1) p = 1 - p;
  return { active: true, progress: clamp01(p), iteration };
}

/** Evaluates a numeric keyframe track at any timestamp `timeSec`. */
export function evaluateKeyframeTrack(keyframes: DrixKeyframe[], timeSec: number, fallback = 0): number {
  const nums = keyframes
    .filter(k => typeof k.value === "number" && Number.isFinite(k.value))
    .slice()
    .sort((a, b) => a.timeSec - b.timeSec);
  if (nums.length === 0) return fallback;
  if (timeSec <= nums[0].timeSec) return nums[0].value as number;
  if (timeSec >= nums[nums.length - 1].timeSec) return nums[nums.length - 1].value as number;

  for (let i = 0; i < nums.length - 1; i++) {
    const a = nums[i];
    const b = nums[i + 1];
    if (timeSec >= a.timeSec && timeSec <= b.timeSec) {
      const span = Math.max(1e-6, b.timeSec - a.timeSec);
      const raw = (timeSec - a.timeSec) / span;
      const eased = evaluateEasing(raw, (b.easing ?? a.easing ?? "linear") as EasingName);
      return (a.value as number) + ((b.value as number) - (a.value as number)) * eased;
    }
  }
  return fallback;
}

/** Evaluates all animation tracks attached to a layer at `timeSec`. */
export function evaluateLayerAnimations(tracks: DrixAnimationTrack[] | undefined, timeSec: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (!tracks?.length) return out;
  for (const track of tracks) {
    out[track.property] = evaluateKeyframeTrack(track.keyframes, timeSec, 0);
  }
  return out;
}

/** Evaluates exact position + tangent rotation angle (degrees) along any motion path at t in [0..1]. */
export function evaluateMotionPath(path: MotionPath, tInput: number): { x: number; y: number; tangentDeg: number } {
  const t = clamp01(tInput);
  const samplePoint = (u: number): { x: number; y: number } => {
    if (path.kind === "line") {
      return { x: path.from.x + (path.to.x - path.from.x) * u, y: path.from.y + (path.to.y - path.from.y) * u };
    }
    if (path.kind === "quad-bezier") {
      const inv = 1 - u;
      return {
        x: inv * inv * path.p0.x + 2 * inv * u * path.p1.x + u * u * path.p2.x,
        y: inv * inv * path.p0.y + 2 * inv * u * path.p1.y + u * u * path.p2.y
      };
    }
    if (path.kind === "cubic-bezier") {
      const inv = 1 - u;
      return {
        x: inv ** 3 * path.p0.x + 3 * inv ** 2 * u * path.p1.x + 3 * inv * u ** 2 * path.p2.x + u ** 3 * path.p3.x,
        y: inv ** 3 * path.p0.y + 3 * inv ** 2 * u * path.p1.y + 3 * inv * u ** 2 * path.p2.y + u ** 3 * path.p3.y
      };
    }
    if (path.kind === "arc") {
      const a = ((path.startAngleDeg + (path.endAngleDeg - path.startAngleDeg) * u) * Math.PI) / 180;
      return { x: path.cx + Math.cos(a) * path.radius, y: path.cy + Math.sin(a) * path.radius };
    }
    // polyline
    const pts = path.points;
    if (pts.length === 0) return { x: 0, y: 0 };
    if (pts.length === 1) return pts[0];
    const scaled = u * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(scaled));
    const f = scaled - idx;
    return { x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * f, y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * f };
  };

  const p = samplePoint(t);
  const pNext = samplePoint(Math.min(1, t + 0.005));
  const pPrev = samplePoint(Math.max(0, t - 0.005));
  const tangentDeg = (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) / Math.PI;
  return { x: p.x, y: p.y, tangentDeg };
}

export type TransitionState = {
  opacity: number;
  offsetXRatio: number;
  offsetYRatio: number;
  scale: number;
  blurPx: number;
  clipProgress: number;
};

export function evaluateTransition(kind: DrixTransitionKind, rawProgress: number): TransitionState {
  const e = evaluateEasing(rawProgress, "ease-out");
  switch (kind) {
    case "none":
      return { opacity: 1, offsetXRatio: 0, offsetYRatio: 0, scale: 1, blurPx: 0, clipProgress: 1 };
    case "fade":
      return { opacity: e, offsetXRatio: 0, offsetYRatio: 0, scale: 1, blurPx: 0, clipProgress: 1 };
    case "dissolve":
      return { opacity: e, offsetXRatio: 0, offsetYRatio: 0, scale: 1, blurPx: (1 - e) * 10, clipProgress: 1 };
    case "slide-left":
      return { opacity: 0.4 + 0.6 * e, offsetXRatio: 1 - e, offsetYRatio: 0, scale: 1, blurPx: 0, clipProgress: 1 };
    case "slide-right":
      return { opacity: 0.4 + 0.6 * e, offsetXRatio: -(1 - e), offsetYRatio: 0, scale: 1, blurPx: 0, clipProgress: 1 };
    case "slide-up":
      return { opacity: 0.3 + 0.7 * e, offsetXRatio: 0, offsetYRatio: 1 - e, scale: 1, blurPx: 0, clipProgress: 1 };
    case "zoom":
      return { opacity: e, offsetXRatio: 0, offsetYRatio: 0, scale: 1.12 - 0.12 * e, blurPx: 0, clipProgress: 1 };
    case "wipe-left":
    case "wipe-right":
    case "curtain":
    case "iris":
      return { opacity: 1, offsetXRatio: 0, offsetYRatio: 0, scale: 1, blurPx: 0, clipProgress: e };
  }
}
