// Manufacturer-independent network digital mixer types, profiles, taper math & validators.
// Shared cleanly by Next.js UI and unit tests (zero Node.js dependencies).

export type MixerVendorId = "behringer" | "midas" | "yamaha" | "allen_heath";

export type SupportedMixerModelId = "XR12" | "XR16" | "XR18" | "X18" | "MR12" | "MR18";

export type MixerCapabilityProfile = {
  id: SupportedMixerModelId;
  vendor: "Behringer" | "Midas";
  family: "X AIR" | "M AIR";
  protocol: "OSC over UDP (port 10024)";
  channels: number;
  buses: number;
  supportsEq: boolean;
  supportsDyn: boolean;
  supportsHpf: boolean;
  supportsSnapshots: boolean;
  supportsMeters: boolean;
  audioTransport: string;
  usbMultitrack: boolean;
  validationStatus: "protocol-implemented-hardware-pending";
};

export const SUPPORTED_MIXER_PROFILES: Record<SupportedMixerModelId, MixerCapabilityProfile> = {
  XR12: { id: "XR12", vendor: "Behringer", family: "X AIR", protocol: "OSC over UDP (port 10024)", channels: 12, buses: 2, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "2-channel USB flash recording only (no USB multitrack)", usbMultitrack: false, validationStatus: "protocol-implemented-hardware-pending" },
  XR16: { id: "XR16", vendor: "Behringer", family: "X AIR", protocol: "OSC over UDP (port 10024)", channels: 16, buses: 4, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "2-channel USB flash recording only (no USB multitrack)", usbMultitrack: false, validationStatus: "protocol-implemented-hardware-pending" },
  XR18: { id: "XR18", vendor: "Behringer", family: "X AIR", protocol: "OSC over UDP (port 10024)", channels: 18, buses: 6, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "18×18 USB Audio (ASIO on Windows / Core Audio on macOS)", usbMultitrack: true, validationStatus: "protocol-implemented-hardware-pending" },
  X18:  { id: "X18",  vendor: "Behringer", family: "X AIR", protocol: "OSC over UDP (port 10024)", channels: 18, buses: 6, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "18×18 USB Audio (ASIO on Windows / Core Audio on macOS)", usbMultitrack: true, validationStatus: "protocol-implemented-hardware-pending" },
  MR12: { id: "MR12", vendor: "Midas",     family: "M AIR", protocol: "OSC over UDP (port 10024)", channels: 12, buses: 2, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "2-channel USB flash recording only (no USB multitrack)", usbMultitrack: false, validationStatus: "protocol-implemented-hardware-pending" },
  MR18: { id: "MR18", vendor: "Midas",     family: "M AIR", protocol: "OSC over UDP (port 10024)", channels: 18, buses: 6, supportsEq: true, supportsDyn: true, supportsHpf: true, supportsSnapshots: true, supportsMeters: true, audioTransport: "18×18 USB Audio (ASIO on Windows / Core Audio on macOS)", usbMultitrack: true, validationStatus: "protocol-implemented-hardware-pending" },
};

export const FUTURE_MIXER_ROADMAP = [
  { vendor: "Behringer / Midas", family: "X32 / M32", status: "Not yet implemented" },
  { vendor: "Yamaha", family: "TF / DM / CL / QL", status: "Not yet implemented" },
  { vendor: "Allen & Heath", family: "QU / SQ / dLive", status: "Not yet implemented" },
] as const;

export function isPrivateLocalIpv4(ip: string): boolean {
  if (typeof ip !== "string") return false;
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map(p => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some(n => n < 0 || n > 255)) return false;
  const [a, b] = nums;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 127) return true;
  return false;
}

/**
 * Behringer X AIR piecewise linear fader taper (0.0..1.0 <-> -90..+10 dB).
 */
export function xAirFaderToDb(fader: number): number {
  const f = Math.max(0, Math.min(1, Number.isFinite(fader) ? fader : 0));
  if (f <= 0.0001) return -90;
  if (f >= 0.5) return Number(((f * 40) - 30).toFixed(1));
  if (f >= 0.25) return Number(((f * 80) - 50).toFixed(1));
  if (f >= 0.0625) return Number(((f * 160) - 70).toFixed(1));
  return Number(((f * 480) - 90).toFixed(1));
}

export function dbToXAirFader(db: number): number {
  const d = Math.max(-90, Math.min(10, Number.isFinite(db) ? db : -90));
  if (d >= -10) return Number(((d + 30) / 40).toFixed(4));
  if (d >= -30) return Number(((d + 50) / 80).toFixed(4));
  if (d >= -60) return Number(((d + 70) / 160).toFixed(4));
  return Number(((d + 90) / 480).toFixed(4));
}

export function formatDbReadout(db: number): string {
  if (db <= -89.5) return "-inf";
  return db > 0 ? `+${db.toFixed(1)}` : db.toFixed(1);
}
