"use client";

import { useRef } from "react";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function RotaryKnob({
  label,
  value,
  min,
  max,
  defaultValue,
  log = false,
  format = v => v.toFixed(1),
  onChange,
  onCommit,
  accent = "#ff375f",
  size = 46
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  defaultValue?: number;
  log?: boolean;
  format?: (value: number) => string;
  onChange: (next: number) => void;
  onCommit?: () => void;
  accent?: string;
  size?: number;
}) {
  const dragRef = useRef<{ startY: number; startQ: number } | null>(null);
  const toNorm = (v: number) => {
    if (log && min > 0 && max > min) {
      return clamp(Math.log(Math.max(min, v) / min) / Math.log(max / min), 0, 1);
    }
    return clamp((v - min) / Math.max(1e-6, max - min), 0, 1);
  };
  const fromNorm = (q: number) => {
    const c = clamp(q, 0, 1);
    if (log && min > 0 && max > min) return min * Math.pow(max / min, c);
    return min + c * (max - min);
  };

  const q = toNorm(value);
  const r = size / 2;
  const arcR = r - 2;
  const capR = r - 7;
  const a0 = 0.75 * Math.PI;
  const aEnd = a0 + 1.5 * Math.PI;
  const aVal = a0 + q * 1.5 * Math.PI;
  const pt = (ang: number, rad: number) => `${(r + rad * Math.cos(ang)).toFixed(2)} ${(r + rad * Math.sin(ang)).toFixed(2)}`;
  const gradId = `knob-cap-${label.replace(/[^a-z0-9]/gi, "").toLowerCase() || "k"}`;

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      aria-valuetext={format(value)}
      onPointerDown={e => {
        dragRef.current = { startY: e.clientY, startQ: q };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        if (!dragRef.current) return;
        const sensitivity = e.shiftKey ? 600 : 150;
        const nextQ = dragRef.current.startQ + (dragRef.current.startY - e.clientY) / sensitivity;
        onChange(fromNorm(nextQ));
      }}
      onPointerUp={e => {
        if (dragRef.current) {
          dragRef.current = null;
          onCommit?.();
        }
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onDoubleClick={() => {
        if (defaultValue !== undefined) {
          onChange(defaultValue);
          onCommit?.();
        }
      }}
      onKeyDown={e => {
        const step = e.shiftKey ? 0.01 : 0.05;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          onChange(fromNorm(q + step));
          onCommit?.();
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          onChange(fromNorm(q - step));
          onCommit?.();
        }
      }}
      className="flex min-w-[56px] cursor-ns-resize select-none flex-col items-center gap-0.5 touch-none outline-none focus-visible:ring-1 focus-visible:ring-[#ff375f]/60 rounded"
      title={`${label}: ${format(value)} (drag up/down, Shift=fine, double-click resets)`}
    >
      <svg width={size} height={size} className="overflow-visible">
        <defs>
          <radialGradient id={gradId} cx="40%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#6a666e" />
            <stop offset="60%" stopColor="#38353b" />
            <stop offset="100%" stopColor="#201e22" />
          </radialGradient>
        </defs>
        <path
          d={`M${pt(a0, arcR)}A${arcR} ${arcR} 0 1 1 ${pt(aEnd, arcR)}`}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={2}
          strokeLinecap="round"
        />
        {q > 0.002 && (
          <path
            d={`M${pt(a0, arcR)}A${arcR} ${arcR} 0 ${q > 0.667 ? 1 : 0} 1 ${pt(aVal, arcR)}`}
            fill="none"
            stroke={accent}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
        <circle cx={r} cy={r + 1.5} r={capR} fill="rgba(0,0,0,0.45)" />
        <circle cx={r} cy={r} r={capR} fill={`url(#${gradId})`} stroke="rgba(0,0,0,0.6)" />
        <circle cx={r} cy={r} r={capR - 0.7} fill="none" stroke="rgba(255,255,255,0.16)" />
        <path d={`M${pt(aVal, capR * 0.42)}L${pt(aVal, capR * 0.8)}`} stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" />
      </svg>
      <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#a1a1a8]">{label}</span>
      <b className="font-mono text-[10px] font-semibold text-[#f5f5f7] tabular-nums">{format(value)}</b>
    </div>
  );
}
