/**
 * The workstation permits only these four approved font families.
 * Unknown persisted values are normalized instead of reaching Canvas CSS.
 */
export const APPROVED_FONT_FAMILIES = [
  "SF Pro",
  "Clash Grotesk",
  "Poppins",
  "DM Sans"
] as const;

export type ApprovedFontFamily = typeof APPROVED_FONT_FAMILIES[number];

export function resolveApprovedFontFamily(value?: string | null): ApprovedFontFamily {
  const normalized = value?.trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (!normalized) return "DM Sans";

  if (normalized === "sf pro text" || normalized === "sf pro display") return "SF Pro";

  return APPROVED_FONT_FAMILIES.find(font => font.toLowerCase() === normalized) ?? "DM Sans";
}
