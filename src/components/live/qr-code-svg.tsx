"use client";

import { useMemo } from "react";
import { encodeQrMatrix } from "@/lib/qr-code";

export function QrCodeSvg({
  value,
  size = 176,
  quietZone = 4,
  className = ""
}: {
  value: string;
  size?: number;
  quietZone?: number;
  className?: string;
}) {
  const qr = useMemo(() => {
    if (!value) return null;
    try {
      const matrix = encodeQrMatrix(value);
      const dim = matrix.length + quietZone * 2;
      const parts: string[] = [];
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (matrix[r][c]) {
            parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
          }
        }
      }
      return { dim, path: parts.join("") };
    } catch {
      return null;
    }
  }, [value, quietZone]);

  if (!qr) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${qr.dim} ${qr.dim}`}
      role="img"
      aria-label="QR code to open Switcher Remote"
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={qr.dim} height={qr.dim} fill="#ffffff" />
      <path d={qr.path} fill="#09090b" />
    </svg>
  );
}
