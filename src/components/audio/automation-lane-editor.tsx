"use client";

import type { MouseEvent } from "react";

import { interpolate, type AutomationPoint } from "@/lib/audio-timeline";
export type { AutomationPoint };

export function AutomationLaneEditor({
  label,
  points,
  duration,
  minValue,
  maxValue,
  cursorTime,
  onChange
}: {
  label: string;
  points: AutomationPoint[];
  duration: number;
  minValue: number;
  maxValue: number;
  cursorTime: number;
  onChange: (points: AutomationPoint[]) => void;
}) {
  const span = Math.max(1, duration);
  const xFor = (time: number) => Math.max(0, Math.min(100, time / span * 100));
  const yFor = (value: number) => 100 - Math.max(0, Math.min(1, (value - minValue) / (maxValue - minValue))) * 100;
  const ordered = [...points].filter(point => Number.isFinite(point.time) && Number.isFinite(point.value))
    .sort((a, b) => a.time - b.time);

  function addPoint(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const point = {
      time: Math.round(x * span * 100) / 100,
      curve: ordered[0]?.curve,
      value: Math.round((maxValue - y * (maxValue - minValue)) * 100) / 100
    };
    onChange([...ordered.filter(item => Math.abs(item.time - point.time) > 0.01), point].sort((a, b) => a.time - b.time));
  }

  const polyline = ordered.flatMap((point,i) => {
    const next = ordered[i+1];
    if (!next) return [point];
    if (point.curve === "step") return [point,{...point,time:next.time}];
    if (point.curve !== "smooth") return [point];
    return Array.from({length:32},(_,j) => {
      const time=point.time+(next.time-point.time)*j/32;
      return {time,value:interpolate(point,next,time)};
    });
  }).map(point => `${xFor(point.time) * 10},${yFor(point.value) * 1.6}`).join(" ");

  return (
    <section className="rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)] p-2">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-medium text-[#f5f5f7]">{label} · {ordered.length} points</span>
        <span className="font-mono text-[8px] text-[#71717a]">{minValue.toFixed(1)} to {maxValue.toFixed(1)}</span>
      </div>
      <div
        role="application"
        aria-label={`${label} automation graph. Click to add or move a point; select a point to remove it.`}
        tabIndex={0}
        onClick={addPoint}
        className="relative h-28 cursor-crosshair overflow-hidden rounded border border-white/[0.11] bg-[rgba(8,8,12,0.68)]"
      >
        <svg viewBox="0 0 1000 160" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          {[0, 1, 2, 3, 4].map(index => <line key={index} x1="0" x2="1000" y1={index * 40} y2={index * 40} stroke="#273443" strokeWidth="1" />)}
          <line x1={xFor(cursorTime) * 10} x2={xFor(cursorTime) * 10} y1="0" y2="160" stroke="#d6a84b" strokeDasharray="5 5" strokeWidth="2" />
          {ordered.length > 1 && <polyline points={polyline} fill="none" stroke="#4aa3df" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
        </svg>
        {ordered.map((point, index) => (
          <button
            key={`${point.time}-${index}`}
            type="button"
            title={`${point.time.toFixed(2)}s · ${point.value.toFixed(2)} — remove point`}
            aria-label={`Remove ${label} automation point at ${point.time.toFixed(2)} seconds`}
            onClick={event => {
              event.stopPropagation();
              onChange(ordered.filter((_, pointIndex) => pointIndex !== index));
            }}
            className="absolute z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/[0.14] bg-white/[0.11] shadow"
            style={{ left: `${xFor(point.time)}%`, top: `${yFor(point.value)}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between text-[8px] text-[#71717a]">
        <span>0:00</span><span>Click graph to add · click a point to remove</span><span>{span.toFixed(1)}s</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {ordered.slice(0, 8).map((point, index) => (
          <span key={`${point.time}-label-${index}`} className="rounded bg-[rgba(18,18,24,0.58)] px-1.5 py-1 font-mono text-[8px] text-[#f5f5f7]">
            {point.time.toFixed(2)}s · {point.value.toFixed(2)}
          </span>
        ))}
        {ordered.length > 8 && <span className="px-1 py-1 text-[8px] text-[#71717a]">+{ordered.length - 8} more</span>}
      </div>
    </section>
  );
}
