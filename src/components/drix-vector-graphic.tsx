"use client";

import type { StickerIconKind } from "@/lib/types";

/**
 * Crisp broadcast vector graphics for DRIX STUDIO overlays, badges, and callouts.
 * Zero system emojis — pure geometric SVG paths rendered consistently across OSes.
 */
export function DrixVectorIcon({
  kind,
  className = "h-3.5 w-3.5",
  color = "currentColor"
}: {
  kind: StickerIconKind;
  className?: string;
  color?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 2.1,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const
  };

  switch (kind) {
    case "play":
      return (
        <svg {...common} stroke="none" fill={color}>
          <polygon points="6,4 20,12 6,20" />
        </svg>
      );
    case "thumbs-up":
      return (
        <svg {...common}>
          <path d="M7 10v11" />
          <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common} strokeWidth={2.6}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "bell":
      return (
        <svg {...common}>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      );
    case "link":
      return (
        <svg {...common}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "clapper":
      return (
        <svg {...common}>
          <path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
          <path d="m6.2 5.3 3.1 3.9" />
          <path d="m12.4 3.4 3.1 4" />
          <path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );
    case "share":
      return (
        <svg {...common}>
          <path d="M7 17 17 7" />
          <path d="M7 7h10v10" />
        </svg>
      );
    case "message":
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "check-badge":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="m8.5 12.5 2.4 2.4 4.8-5.2" />
        </svg>
      );
    case "rec-dot":
      return (
        <svg {...common} stroke="none" fill={color}>
          <circle cx="12" cy="12" r="6.5" />
        </svg>
      );
    case "radio":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2.2" fill={color} stroke="none" />
          <path d="M16.2 7.8a6 6 0 0 1 0 8.4" />
          <path d="M7.8 16.2a6 6 0 0 1 0-8.4" />
          <path d="M19.1 4.9a10 10 0 0 1 0 14.2" />
          <path d="M4.9 19.1a10 10 0 0 1 0-14.2" />
        </svg>
      );
    case "camera":
      return (
        <svg {...common}>
          <path d="m22 8-6 4 6 4V8Z" />
          <rect x="2" y="6" width="14" height="12" rx="2" />
        </svg>
      );
    case "film":
      return (
        <svg {...common}>
          <rect x="2" y="3" width="20" height="18" rx="2" />
          <path d="M7 3v18M17 3v18M2 9h5M17 9h5M2 15h5M17 15h5" />
        </svg>
      );
    case "fast-forward":
      return (
        <svg {...common} stroke="none" fill={color}>
          <polygon points="4,5 13,12 4,19" />
          <polygon points="12,5 21,12 12,19" />
        </svg>
      );
    case "volume":
      return (
        <svg {...common}>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a10 10 0 0 1 0 14" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.5" />
          <polyline points="12 6.5 12 12 16 14" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg {...common} strokeWidth={2.5}>
          <path d="M4 12h16" />
          <path d="m14 6 6 6-6 6" />
        </svg>
      );
    case "arrow-down":
      return (
        <svg {...common} strokeWidth={2.5}>
          <path d="M12 4v16" />
          <path d="m6 14 6 6 6-6" />
        </svg>
      );
    case "check":
      return (
        <svg {...common} strokeWidth={2.6}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="m8 12.3 2.8 2.8L16.5 9" />
        </svg>
      );
    case "cross":
      return (
        <svg {...common} strokeWidth={2.6}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </svg>
      );
    case "tag":
      return (
        <svg {...common}>
          <path d="M12 2H2v10l9.3 9.3a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4Z" />
          <circle cx="7" cy="7" r="1.2" fill={color} stroke="none" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 16v-4.5" />
          <circle cx="12" cy="8" r="0.8" fill={color} stroke="none" />
        </svg>
      );
    case "alert":
      return (
        <svg {...common}>
          <path d="m12 3 9.5 17H2.5Z" />
          <path d="M12 9.5v4.5" />
          <circle cx="12" cy="17" r="0.8" fill={color} stroke="none" />
        </svg>
      );
    case "award":
      return (
        <svg {...common}>
          <circle cx="12" cy="8.5" r="5.5" />
          <path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5" />
        </svg>
      );
    case "crosshair":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
      );
    case "waveform":
      return (
        <svg {...common} strokeWidth={2.4}>
          <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
        </svg>
      );
    case "star":
      return (
        <svg {...common} fill={color} stroke="none">
          <polygon points="12,2.5 15,8.6 21.8,9.5 16.9,14.2 18.1,21 12,17.8 5.9,21 7.1,14.2 2.2,9.5 9,8.6" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...common}>
          <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
        </svg>
      );
    case "mic":
      return (
        <svg {...common}>
          <rect x="9" y="2" width="6" height="11" rx="3" />
          <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
          <path d="M12 18v4M8.5 22h7" />
        </svg>
      );
    case "frame-corners":
      return (
        <svg {...common} strokeWidth={2.3}>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      );
    case "diamond":
      return (
        <svg {...common}>
          <polygon points="12,3 21,12 12,21 3,12" />
        </svg>
      );
    case "layers":
      return (
        <svg {...common}>
          <polygon points="12,3 21,8 12,13 3,8" />
          <polyline points="3,13 12,18 21,13" />
          <polyline points="3,17 12,22 21,17" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 2 4 5.5v6c0 5 3.4 9.2 8 10.5 4.6-1.3 8-5.5 8-10.5v-6Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
}
