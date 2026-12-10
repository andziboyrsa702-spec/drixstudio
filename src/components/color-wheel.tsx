"use client";

import { useCallback, useEffect, useRef } from "react";

type ColorWheelProps = {
  /** Horizontal color balance (-100 cool blue to +100 warm amber) */
  temperature: number;
  /** Vertical color balance (-100 green to +100 magenta) */
  tint: number;
  /** Optional luminance/exposure readout (-100 to +100) */
  exposure?: number;
  /** Diameter in CSS pixels */
  size?: number;
  label?: string;
  onChange: (next: { temperature: number; tint: number }) => void;
  onReset?: () => void;
};

/**
 * Interactive HSV Color Balance Wheel rendered on an HTML5 canvas.
 * Dragging the crosshair puck smoothly maps polar offset into Temperature (X)
 * and Tint (Y) grading parameters. Double-clicking resets to neutral center.
 */
export function ColorWheel({
  temperature,
  tint,
  exposure,
  size = 152,
  label = "Color Balance",
  onChange,
  onReset
}: ColorWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);

  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== "undefined" ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const pixelSize = Math.round(size * dpr);
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerRadius = size / 2 - 4;
    const innerRadius = outerRadius - 12;

    // 1. Outer hue ring (360 degrees segmented smoothly)
    for (let deg = 0; deg < 360; deg += 2) {
      const start = ((deg - 1) * Math.PI) / 180;
      const end = ((deg + 2) * Math.PI) / 180;
      // Align 0 deg (+X) with warm amber (~32 deg), 180 deg (-X) with cool blue (~212 deg),
      // -Y (270 deg) with magenta (~315 deg), +Y (90 deg) with green (~135 deg)
      const hue = (32 + deg) % 360;
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, start, end);
      ctx.arc(cx, cy, innerRadius, end, start, true);
      ctx.closePath();
      ctx.fillStyle = `hsl(${hue}, 82%, 54%)`;
      ctx.fill();
    }

    // 2. Inner dark wheel well
    const wellGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, innerRadius);
    wellGrad.addColorStop(0, "#1d222b");
    wellGrad.addColorStop(0.7, "#12161d");
    wellGrad.addColorStop(1, "#0b0d12");
    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius - 1, 0, Math.PI * 2);
    ctx.fillStyle = wellGrad;
    ctx.fill();

    // Subtle color tint glow inside the well reflecting current temperature/tint
    if (temperature !== 0 || tint !== 0) {
      const tintR = Math.max(0, Math.min(255, Math.round(128 + temperature * 1.15 + tint * 0.45)));
      const tintG = Math.max(0, Math.min(255, Math.round(128 - tint * 1.05)));
      const tintB = Math.max(0, Math.min(255, Math.round(128 - temperature * 1.15 + tint * 0.55)));
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, innerRadius - 2);
      glow.addColorStop(0, `rgba(${tintR}, ${tintG}, ${tintB}, 0.24)`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius - 2, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    // 3. Precision crosshair & concentric guide rings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, (innerRadius - 2) * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - innerRadius + 4, cy);
    ctx.lineTo(cx + innerRadius - 4, cy);
    ctx.moveTo(cx, cy - innerRadius + 4);
    ctx.lineTo(cx, cy + innerRadius - 4);
    ctx.stroke();

    // Crisp rim border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius - 1, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Control puck position mapped from temperature (-100..100) & tint (-100..100)
    const maxTravel = innerRadius - 8;
    const rawX = (temperature / 100) * maxTravel;
    const rawY = -(tint / 100) * maxTravel;
    const dist = Math.hypot(rawX, rawY);
    const scale = dist > maxTravel ? maxTravel / dist : 1;
    const px = cx + rawX * scale;
    const py = cy + rawY * scale;

    // Vector line from center to puck
    ctx.strokeStyle = "rgba(45, 140, 255, 0.8)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Puck outer ring + center dot
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#0e1117";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#3b9bff";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.restore();
  }, [size, temperature, tint]);

  useEffect(() => {
    drawWheel();
  }, [drawWheel]);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxTravel = rect.width / 2 - 18;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxTravel) {
        dx = (dx / dist) * maxTravel;
        dy = (dy / dist) * maxTravel;
      }
      const nextTemp = Math.max(-100, Math.min(100, Math.round((dx / maxTravel) * 100)));
      const nextTint = Math.max(-100, Math.min(100, Math.round((-dy / maxTravel) * 100)));
      onChange({ temperature: nextTemp, tint: nextTint });
    },
    [onChange]
  );

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div className="flex w-full items-center justify-between px-0.5 text-[10.5px]">
        <span className="font-medium text-[#b8c1cd]">{label}</span>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="font-mono text-[10px] text-[#788496] hover:text-[#3b9bff] cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
      <canvas
        ref={canvasRef}
        role="application"
        aria-label={`${label} interactive color wheel`}
        style={{ width: `${size}px`, height: `${size}px` }}
        onPointerDown={e => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={e => {
          if (!draggingRef.current) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={e => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={e => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onDoubleClick={() => {
          onChange({ temperature: 0, tint: 0 });
        }}
        title="Drag to balance Temperature & Tint · Double-click to reset"
        className="cursor-crosshair touch-none rounded-full"
      />
      <div className="flex w-full items-center justify-center gap-3 font-mono text-[10px] text-[#8a94a4]">
        <span>
          T: <strong className="text-[#3b9bff]">{temperature > 0 ? `+${temperature}` : temperature}</strong>
        </span>
        <span>
          G/M: <strong className="text-[#3b9bff]">{tint > 0 ? `+${tint}` : tint}</strong>
        </span>
        {typeof exposure === "number" && (
          <span>
            L: <strong className="text-[#d6dde8]">{exposure > 0 ? `+${exposure}` : exposure}</strong>
          </span>
        )}
      </div>
    </div>
  );
}
