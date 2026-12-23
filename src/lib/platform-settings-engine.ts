// Pure domain engine for DRIX STUDIO Platform Settings Control Centre.
// Zero browser/server runtime dependencies so it is directly unit-testable.

export type SettingsCategoryId =
  | "account"
  | "workspace"
  | "creative"
  | "production"
  | "brand"
  | "storage"
  | "integrations"
  | "publishing"
  | "notifications"
  | "security"
  | "accessibility"
  | "data"
  | "subscription"
  | "diagnostics";

export type SettingsScope =
  | "app-default"
  | "workspace"
  | "workspace-enforced"
  | "project"
  | "personal"
  | "device";

export type PlatformPreferences = {
  // Existing backward-compatible core production keys
  defaultResolution: "1080p" | "1440p" | "4k";
  defaultFps: 24 | 30 | 60;
  defaultAspect: "16:9" | "9:16" | "4:5" | "1:1";
  defaultSampleRate: 44100 | 48000 | 96000;
  autosaveSeconds: number;
  notifyRenderDone: boolean;
  notifyTeamComments: boolean;
  // Extended Production & Export
  exportCodec: "h264" | "h265" | "prores_proxy" | "webm_vp9";
  exportBitrateMbps: number;
  renderQuality: "draft" | "balanced" | "master";
  audioFormat: "aac" | "wav_24" | "flac";
  exportNamingTemplate: string;
  // Creative Environment
  proxyPreviewEnabled: boolean;
  previewQuality: "quarter" | "half" | "full";
  timelineSnapEnabled: boolean;
  showSafeGuides: boolean;
  defaultGridColumns: 4 | 8 | 12;
  // Brand & Creative Standards
  enforceBrandTokens: boolean;
  requireLogoClearspace: boolean;
  defaultCaptionStyle: "minimal" | "broadcast" | "bold";
  // Storage & Media
  autoGenerateProxies: boolean;
  mediaUploadNaming: "preserve" | "normalized" | "dated";
  // Publishing & Delivery
  defaultPublishVisibility: "private" | "unlisted" | "public";
  defaultLinkExpiryDays: 7 | 14 | 30 | 90;
  defaultScheduleTimezone: string;
  // Notifications & Activity
  notifyPublishFailures: boolean;
  notifyApprovalRequests: boolean;
  notifyStorageWarnings: boolean;
  notifySecurityEvents: boolean;
  // Accessibility & Interface
  reducedMotion: boolean;
  highContrastBorders: boolean;
  uiScale: "compact" | "default" | "comfortable";
  showKeyboardHints: boolean;
  focusRingStyle: "standard" | "prominent";
};

export const SETTINGS_SCHEMA_VERSION = 2;

export const DEFAULT_PLATFORM_PREFERENCES: PlatformPreferences = {
  defaultResolution: "1080p",
  defaultFps: 30,
  defaultAspect: "16:9",
  defaultSampleRate: 48000,
  autosaveSeconds: 15,
  notifyRenderDone: true,
  notifyTeamComments: true,
  exportCodec: "h264",
  exportBitrateMbps: 18,
  renderQuality: "balanced",
  audioFormat: "aac",
  exportNamingTemplate: "{project}_{resolution}_{fps}fps_{date}",
  proxyPreviewEnabled: true,
  previewQuality: "half",
  timelineSnapEnabled: true,
  showSafeGuides: true,
  defaultGridColumns: 12,
  enforceBrandTokens: false,
  requireLogoClearspace: true,
  defaultCaptionStyle: "broadcast",
  autoGenerateProxies: false,
  mediaUploadNaming: "normalized",
  defaultPublishVisibility: "unlisted",
  defaultLinkExpiryDays: 14,
  defaultScheduleTimezone: "Africa/Johannesburg",
  notifyPublishFailures: true,
  notifyApprovalRequests: true,
  notifyStorageWarnings: true,
  notifySecurityEvents: true,
  reducedMotion: false,
  highContrastBorders: false,
  uiScale: "default",
  showKeyboardHints: true,
  focusRingStyle: "standard",
};

export type SettingsCategoryMeta = {
  id: SettingsCategoryId;
  group: "Identity & Org" | "Production" | "Ecosystem" | "Security & System";
  label: string;
  description: string;
  keywords: string[];
};

export const SETTINGS_CATEGORIES: SettingsCategoryMeta[] = [
  { id: "account", group: "Identity & Org", label: "Account & Identity", description: "Creator profile, avatar, credits, studio name and time zone.", keywords: ["profile", "avatar", "name", "email", "bio", "timezone", "credits"] },
  { id: "workspace", group: "Identity & Org", label: "Workspace Management", description: "Organisation defaults, enforced production policies and team context.", keywords: ["organisation", "workspace", "policy", "enforce", "defaults", "slug"] },
  { id: "creative", group: "Production", label: "Creative Environment", description: "Timeline snapping, preview quality, proxies and safe guides.", keywords: ["timeline", "snap", "grid", "proxy", "preview", "guides", "editor"] },
  { id: "production", group: "Production", label: "Production & Export", description: "Resolution, frame rate, codec, bitrate, audio format, naming and autosave.", keywords: ["export", "resolution", "4k", "fps", "codec", "h264", "prores", "bitrate", "sample rate", "autosave", "naming"] },
  { id: "brand", group: "Production", label: "Brand & Creative Standards", description: "Brand identity token defaults, logo clearspace and caption styling.", keywords: ["brand", "logo", "clearspace", "tokens", "captions", "typography"] },
  { id: "storage", group: "Production", label: "Storage & Media", description: "Media upload conventions, proxy generation and local browser cache.", keywords: ["storage", "media", "cache", "upload", "quota", "bytes", "disk"] },
  { id: "integrations", group: "Ecosystem", label: "Connected Services", description: "Live social publishing accounts, connection state and OAuth health.", keywords: ["oauth", "youtube", "tiktok", "instagram", "facebook", "linkedin", "twitch", "integrations", "connected"] },
  { id: "publishing", group: "Ecosystem", label: "Publishing & Delivery", description: "Default visibility, scheduler timezone and client delivery link expiry.", keywords: ["publish", "delivery", "visibility", "unlisted", "expiry", "schedule", "links"] },
  { id: "notifications", group: "Ecosystem", label: "Notifications & Activity", description: "In-app alerts for exports, reviews, approvals, failures and security.", keywords: ["alerts", "notifications", "render", "comments", "warnings", "activity"] },
  { id: "security", group: "Security & System", label: "Security & Privacy", description: "Sign-in providers, authenticator MFA, password and active sessions.", keywords: ["mfa", "totp", "authenticator", "password", "sessions", "sign out", "security", "oauth"] },
  { id: "accessibility", group: "Security & System", label: "Accessibility & Interface", description: "Motion reduction, UI scale, contrast borders and keyboard hints.", keywords: ["motion", "contrast", "scale", "keyboard", "focus", "accessibility", "a11y"] },
  { id: "data", group: "Security & System", label: "Data, Backup & Control", description: "Account JSON export, retention status, legal policies and account closure.", keywords: ["export", "backup", "gdpr", "retention", "delete", "legal", "privacy", "terms", "cookies"] },
  { id: "subscription", group: "Security & System", label: "Subscription & Usage", description: "Plan tier, storage consumption, monthly meters and seat allowance.", keywords: ["plan", "billing", "stripe", "usage", "seats", "quota", "tier"] },
  { id: "diagnostics", group: "Security & System", label: "System & Diagnostics", description: "Verified runtime health, storage checks, service readiness and report export.", keywords: ["health", "diagnostics", "version", "database", "encryption", "webhook", "report"] },
];

export type SettingsSearchEntry = {
  categoryId: SettingsCategoryId;
  categoryLabel: string;
  controlId: string;
  label: string;
  description: string;
};

export const SETTINGS_SEARCH_INDEX: SettingsSearchEntry[] = [
  { categoryId: "account", categoryLabel: "Account & Identity", controlId: "display_name", label: "Full Name & Avatar", description: "Update your creator profile name, studio brand and photo." },
  { categoryId: "account", categoryLabel: "Account & Identity", controlId: "timezone", label: "Profile Time Zone", description: "Default time zone used across schedules and reviews." },
  { categoryId: "workspace", categoryLabel: "Workspace Management", controlId: "workspace_name", label: "Workspace Name & Policy Enforcement", description: "Configure organisation defaults and optional policy locks." },
  { categoryId: "creative", categoryLabel: "Creative Environment", controlId: "previewQuality", label: "Preview Quality", description: "Quarter, half or full resolution timeline preview." },
  { categoryId: "creative", categoryLabel: "Creative Environment", controlId: "timelineSnapEnabled", label: "Timeline Snapping & Safe Guides", description: "Snap clips to markers and display broadcast safe areas." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "defaultResolution", label: "Default Export Resolution", description: "1080p, 1440p or 4K default project output." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "defaultFps", label: "Default Frame Rate", description: "24, 30 or 60 fps baseline for timelines." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "exportCodec", label: "Export Codec & Bitrate", description: "H.264, H.265, ProRes Proxy or VP9 video encoding defaults." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "defaultSampleRate", label: "Audio Sample Rate & Format", description: "44.1 kHz, 48 kHz or 96 kHz plus AAC, WAV or FLAC output." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "autosaveSeconds", label: "Auto-Save Interval", description: "How often the video editor persists timeline edits (5–120s)." },
  { categoryId: "production", categoryLabel: "Production & Export", controlId: "exportNamingTemplate", label: "Export Naming Template", description: "Pattern using {project}, {resolution}, {fps} and {date}." },
  { categoryId: "brand", categoryLabel: "Brand & Creative Standards", controlId: "enforceBrandTokens", label: "Brand Standards & Clearspace", description: "Encourage approved tokens and logo clearspace across studios." },
  { categoryId: "storage", categoryLabel: "Storage & Media", controlId: "clearCache", label: "Reset Local Studio Cache", description: "Clear browser DAW and preset caches without affecting cloud data." },
  { categoryId: "integrations", categoryLabel: "Connected Services", controlId: "connections", label: "Connected Publishing Accounts", description: "Inspect connected social platforms and reconnect status." },
  { categoryId: "publishing", categoryLabel: "Publishing & Delivery", controlId: "defaultLinkExpiryDays", label: "Delivery Link Expiry", description: "Default expiration window for client delivery packages." },
  { categoryId: "notifications", categoryLabel: "Notifications & Activity", controlId: "notifyRenderDone", label: "In-App Notification Rules", description: "Toggle alerts for exports, reviews, approvals and failures." },
  { categoryId: "security", categoryLabel: "Security & Privacy", controlId: "mfa", label: "Authenticator MFA", description: "Enable or remove TOTP two-factor authentication." },
  { categoryId: "security", categoryLabel: "Security & Privacy", controlId: "password", label: "Change Password & Sessions", description: "Update your password or sign out of all active devices." },
  { categoryId: "accessibility", categoryLabel: "Accessibility & Interface", controlId: "reducedMotion", label: "Reduced Motion & High Contrast", description: "Minimise animations and strengthen panel hairlines." },
  { categoryId: "data", categoryLabel: "Data, Backup & Control", controlId: "exportData", label: "Export Account Data (JSON)", description: "Download a portable snapshot of your profile, settings and projects." },
  { categoryId: "subscription", categoryLabel: "Subscription & Usage", controlId: "planSummary", label: "Current Plan & Usage", description: "View active tier entitlements and jump to Billing." },
  { categoryId: "diagnostics", categoryLabel: "System & Diagnostics", controlId: "diagnosticReport", label: "Diagnostic Health Report", description: "Inspect verified service readiness and download report JSON." },
];

function oneOf<T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeTemplate(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().slice(0, 120).replace(/[<>:"/\\|?*\x00-\x1f]/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeTimezone(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return /^[A-Za-z0-9_+\-/]{2,64}$/.test(trimmed) ? trimmed : fallback;
}

export function normalizePlatformPreferences(value: unknown): PlatformPreferences {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const d = DEFAULT_PLATFORM_PREFERENCES;
  return {
    defaultResolution: oneOf(raw.defaultResolution, ["1080p", "1440p", "4k"] as const, d.defaultResolution),
    defaultFps: oneOf(Number(raw.defaultFps), [24, 30, 60] as const, d.defaultFps),
    defaultAspect: oneOf(raw.defaultAspect, ["16:9", "9:16", "4:5", "1:1"] as const, d.defaultAspect),
    defaultSampleRate: oneOf(Number(raw.defaultSampleRate), [44100, 48000, 96000] as const, d.defaultSampleRate),
    autosaveSeconds: clampInt(raw.autosaveSeconds, 5, 120, d.autosaveSeconds),
    notifyRenderDone: raw.notifyRenderDone !== false,
    notifyTeamComments: raw.notifyTeamComments !== false,
    exportCodec: oneOf(raw.exportCodec, ["h264", "h265", "prores_proxy", "webm_vp9"] as const, d.exportCodec),
    exportBitrateMbps: clampInt(raw.exportBitrateMbps, 2, 200, d.exportBitrateMbps),
    renderQuality: oneOf(raw.renderQuality, ["draft", "balanced", "master"] as const, d.renderQuality),
    audioFormat: oneOf(raw.audioFormat, ["aac", "wav_24", "flac"] as const, d.audioFormat),
    exportNamingTemplate: sanitizeTemplate(raw.exportNamingTemplate, d.exportNamingTemplate),
    proxyPreviewEnabled: raw.proxyPreviewEnabled !== false,
    previewQuality: oneOf(raw.previewQuality, ["quarter", "half", "full"] as const, d.previewQuality),
    timelineSnapEnabled: raw.timelineSnapEnabled !== false,
    showSafeGuides: raw.showSafeGuides !== false,
    defaultGridColumns: oneOf(Number(raw.defaultGridColumns), [4, 8, 12] as const, d.defaultGridColumns),
    enforceBrandTokens: raw.enforceBrandTokens === true,
    requireLogoClearspace: raw.requireLogoClearspace !== false,
    defaultCaptionStyle: oneOf(raw.defaultCaptionStyle, ["minimal", "broadcast", "bold"] as const, d.defaultCaptionStyle),
    autoGenerateProxies: raw.autoGenerateProxies === true,
    mediaUploadNaming: oneOf(raw.mediaUploadNaming, ["preserve", "normalized", "dated"] as const, d.mediaUploadNaming),
    defaultPublishVisibility: oneOf(raw.defaultPublishVisibility, ["private", "unlisted", "public"] as const, d.defaultPublishVisibility),
    defaultLinkExpiryDays: oneOf(Number(raw.defaultLinkExpiryDays), [7, 14, 30, 90] as const, d.defaultLinkExpiryDays),
    defaultScheduleTimezone: sanitizeTimezone(raw.defaultScheduleTimezone, d.defaultScheduleTimezone),
    notifyPublishFailures: raw.notifyPublishFailures !== false,
    notifyApprovalRequests: raw.notifyApprovalRequests !== false,
    notifyStorageWarnings: raw.notifyStorageWarnings !== false,
    notifySecurityEvents: raw.notifySecurityEvents !== false,
    reducedMotion: raw.reducedMotion === true,
    highContrastBorders: raw.highContrastBorders === true,
    uiScale: oneOf(raw.uiScale, ["compact", "default", "comfortable"] as const, d.uiScale),
    showKeyboardHints: raw.showKeyboardHints !== false,
    focusRingStyle: oneOf(raw.focusRingStyle, ["standard", "prominent"] as const, d.focusRingStyle),
  };
}

export type EffectiveSettingsResult = {
  effective: PlatformPreferences;
  sources: Record<keyof PlatformPreferences, SettingsScope>;
};

export function resolveEffectiveSettings(layers: {
  workspace?: Partial<PlatformPreferences>;
  workspaceEnforced?: boolean;
  project?: Partial<PlatformPreferences>;
  personal?: Partial<PlatformPreferences>;
  device?: Partial<PlatformPreferences>;
}): EffectiveSettingsResult {
  const effective = { ...DEFAULT_PLATFORM_PREFERENCES };
  const sources = {} as Record<keyof PlatformPreferences, SettingsScope>;
  const keys = Object.keys(DEFAULT_PLATFORM_PREFERENCES) as Array<keyof PlatformPreferences>;

  for (const key of keys) {
    sources[key] = "app-default";
    if (layers.workspace && Object.hasOwn(layers.workspace, key) && layers.workspace[key] !== undefined) {
      (effective as Record<string, unknown>)[key] = layers.workspace[key];
      sources[key] = layers.workspaceEnforced ? "workspace-enforced" : "workspace";
      if (layers.workspaceEnforced) continue;
    }
    if (layers.project && Object.hasOwn(layers.project, key) && layers.project[key] !== undefined) {
      (effective as Record<string, unknown>)[key] = layers.project[key];
      sources[key] = "project";
    }
    if (layers.personal && Object.hasOwn(layers.personal, key) && layers.personal[key] !== undefined) {
      (effective as Record<string, unknown>)[key] = layers.personal[key];
      sources[key] = "personal";
    }
    if (layers.device && Object.hasOwn(layers.device, key) && layers.device[key] !== undefined) {
      (effective as Record<string, unknown>)[key] = layers.device[key];
      sources[key] = "device";
    }
  }

  return {
    effective: normalizePlatformPreferences(effective),
    sources,
  };
}

export function searchSettings(query: string): SettingsSearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const categoryMatches = new Set(
    SETTINGS_CATEGORIES.filter(
      c =>
        c.label.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.keywords.some(k => k.toLowerCase().includes(q))
    ).map(c => c.id)
  );
  return SETTINGS_SEARCH_INDEX.filter(
    entry =>
      categoryMatches.has(entry.categoryId) ||
      entry.label.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.controlId.toLowerCase().includes(q)
  );
}

export type SerializedSettingsProfile = {
  schema: "drix-settings-profile";
  version: number;
  name: string;
  exportedAt: string;
  preferences: PlatformPreferences;
};

export function serializeSettingsProfile(name: string, preferences: PlatformPreferences): SerializedSettingsProfile {
  return {
    schema: "drix-settings-profile",
    version: SETTINGS_SCHEMA_VERSION,
    name: name.trim().slice(0, 80) || "Custom Profile",
    exportedAt: new Date().toISOString(),
    preferences: normalizePlatformPreferences(preferences),
  };
}

export function parseImportedSettingsProfile(raw: unknown): { ok: true; profile: { name: string; preferences: PlatformPreferences; version: number } } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Profile JSON must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schema !== "drix-settings-profile") {
    return { ok: false, error: "Unrecognised file format. Expected a DRIX Studio settings profile." };
  }
  const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 80) : "";
  if (!name) return { ok: false, error: "Profile is missing a valid name." };
  const version = typeof obj.version === "number" && obj.version >= 1 ? Math.floor(obj.version) : SETTINGS_SCHEMA_VERSION;
  return {
    ok: true,
    profile: {
      name,
      version,
      preferences: normalizePlatformPreferences(obj.preferences),
    },
  };
}

export function formatExportFilenamePreview(template: string, projectName = "StudioCut", resolution = "1080p", fps = 30): string {
  const safeProject = projectName.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "project";
  const date = "2026-12-23";
  return `${template}`
    .replaceAll("{project}", safeProject)
    .replaceAll("{resolution}", resolution)
    .replaceAll("{fps}", String(fps))
    .replaceAll("{date}", date)
    .slice(0, 120);
}
