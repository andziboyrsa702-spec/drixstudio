export type PlanTier = "starter" | "creator" | "professional" | "studio";

export type PlanEntitlements = {
  id: PlanTier;
  name: string;
  monthlyUsd: number;
  tagline: string;
  limits: {
    maxProjects: number | null; // null = unlimited
    storageBytes: number;
    maxExportResolution: "720p" | "1080p" | "1440p" | "4k";
    renderMinutesPerMonth: number;
    transcriptionMinutesPerMonth: number;
    shortsPerMonth: number;
    teamSeats: number;
    maxLiveCameras: number;
    maxRtmpDestinations: number;
  };
  capabilities: {
    aiAssist: boolean;
    shortsFactory: boolean;
    brandLibrary: boolean;
    advancedAudioDsp: boolean;
    multiCamPodcast: boolean;
    teamCollaboration: boolean;
    directPublishing: boolean;
    watermarkFreeExports: boolean;
    lanMixerControl: boolean;
    livingBrandBook: boolean;
    customRoles: boolean;
    clientDeliveryPackages: boolean;
    passwordShareLinks: boolean;
    multiDestinationLive: boolean;
    priorityRendering: boolean;
  };
};

export type FeatureMatrixRow = {
  id: string;
  group: string;
  feature: string;
  requiredTier: PlanTier;
  starter: string;
  creator: string;
  professional: string;
  studio: string;
  href: string;
};

const GB = 1024 * 1024 * 1024;

export const TIER_ORDER: readonly PlanTier[] = ["starter", "creator", "professional", "studio"];

export const TIER_RANK: Record<PlanTier, number> = {
  starter: 0,
  creator: 1,
  professional: 2,
  studio: 3,
};

export function hasPlanAccess(currentTier: PlanTier, requiredTier: PlanTier): boolean {
  return (TIER_RANK[currentTier] ?? 0) >= (TIER_RANK[requiredTier] ?? 0);
}

export type PlanCapabilityKey = keyof PlanEntitlements["capabilities"];

export function minimumTierForCapability(capability: PlanCapabilityKey): PlanTier {
  for (const tier of TIER_ORDER) {
    if (ENTITLEMENTS[tier].capabilities[capability]) return tier;
  }
  return "studio";
}

export const ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  starter: {
    id: "starter",
    name: "Starter",
    monthlyUsd: 0,
    tagline: "Core editing workspace for solo testing, local capture and early projects.",
    limits: {
      maxProjects: 5,
      storageBytes: 5 * GB,
      maxExportResolution: "1080p",
      renderMinutesPerMonth: 60,
      transcriptionMinutesPerMonth: 30,
      shortsPerMonth: 10,
      teamSeats: 1,
      maxLiveCameras: 2,
      maxRtmpDestinations: 1,
    },
    capabilities: {
      aiAssist: false,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: false,
      teamCollaboration: false,
      directPublishing: false,
      watermarkFreeExports: true,
      lanMixerControl: false,
      livingBrandBook: false,
      customRoles: false,
      clientDeliveryPackages: false,
      passwordShareLinks: false,
      multiDestinationLive: false,
      priorityRendering: false,
    },
  },
  creator: {
    id: "creator",
    name: "Creator",
    monthlyUsd: 29,
    tagline: "1440p exports, captions, Shorts Factory, multi-cam podcast and direct publishing.",
    limits: {
      maxProjects: 50,
      storageBytes: 100 * GB,
      maxExportResolution: "1440p",
      renderMinutesPerMonth: 300,
      transcriptionMinutesPerMonth: 300,
      shortsPerMonth: 50,
      teamSeats: 2,
      maxLiveCameras: 4,
      maxRtmpDestinations: 2,
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: false,
      directPublishing: true,
      watermarkFreeExports: true,
      lanMixerControl: true,
      livingBrandBook: false,
      customRoles: false,
      clientDeliveryPackages: false,
      passwordShareLinks: false,
      multiDestinationLive: true,
      priorityRendering: false,
    },
  },
  professional: {
    id: "professional",
    name: "Professional",
    monthlyUsd: 79,
    tagline: "4K UHD exports, full mastering suite, client delivery packages and team collaboration.",
    limits: {
      maxProjects: null,
      storageBytes: 500 * GB,
      maxExportResolution: "4k",
      renderMinutesPerMonth: 1200,
      transcriptionMinutesPerMonth: 1000,
      shortsPerMonth: 200,
      teamSeats: 5,
      maxLiveCameras: 6,
      maxRtmpDestinations: 4,
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: true,
      directPublishing: true,
      watermarkFreeExports: true,
      lanMixerControl: true,
      livingBrandBook: true,
      customRoles: false,
      clientDeliveryPackages: true,
      passwordShareLinks: true,
      multiDestinationLive: true,
      priorityRendering: true,
    },
  },
  studio: {
    id: "studio",
    name: "Studio",
    monthlyUsd: 199,
    tagline: "Production company tier with custom roles, 2 TB storage, 25 seats and 12 live cameras.",
    limits: {
      maxProjects: null,
      storageBytes: 2048 * GB,
      maxExportResolution: "4k",
      renderMinutesPerMonth: 5000,
      transcriptionMinutesPerMonth: 4000,
      shortsPerMonth: 1000,
      teamSeats: 25,
      maxLiveCameras: 12,
      maxRtmpDestinations: 8,
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: true,
      directPublishing: true,
      watermarkFreeExports: true,
      lanMixerControl: true,
      livingBrandBook: true,
      customRoles: true,
      clientDeliveryPackages: true,
      passwordShareLinks: true,
      multiDestinationLive: true,
      priorityRendering: true,
    },
  },
};

export const FEATURE_PLAN_MATRIX: ReadonlyArray<FeatureMatrixRow> = [
  { id: "projects", group: "Workspace", feature: "Active Projects", requiredTier: "starter", starter: "5 projects", creator: "50 projects", professional: "Unlimited", studio: "Unlimited", href: "/projects" },
  { id: "storage", group: "Workspace", feature: "Private Cloud Storage", requiredTier: "starter", starter: "5 GB", creator: "100 GB", professional: "500 GB", studio: "2 TB", href: "/media" },
  { id: "export_res", group: "Video Editor", feature: "Max Export Resolution", requiredTier: "starter", starter: "1080p HD", creator: "1440p QHD", professional: "4K UHD", studio: "4K UHD", href: "/editor" },
  { id: "render_min", group: "Video Editor", feature: "Cloud Render Minutes / mo", requiredTier: "starter", starter: "60 min", creator: "300 min", professional: "1,200 min", studio: "5,000 min", href: "/editor" },
  { id: "priority_render", group: "Video Editor", feature: "Priority Render Queue", requiredTier: "professional", starter: "Standard", creator: "Standard", professional: "Priority", studio: "Priority", href: "/editor" },
  { id: "recording", group: "Audio Studio", feature: "24-bit WAV Recording & DSP", requiredTier: "starter", starter: "Included", creator: "Included", professional: "Included", studio: "Included", href: "/audio" },
  { id: "lan_mixer", group: "Audio Studio", feature: "X AIR / M AIR LAN Mixer Control", requiredTier: "creator", starter: "Locked", creator: "Included", professional: "Included", studio: "Included", href: "/audio" },
  { id: "live_cams", group: "Live Studio", feature: "Live Cameras & Inputs", requiredTier: "starter", starter: "Up to 2", creator: "Up to 4", professional: "Up to 6", studio: "Up to 12", href: "/live" },
  { id: "live_rtmp", group: "Live Studio", feature: "Simultaneous RTMP Destinations", requiredTier: "creator", starter: "1 stream", creator: "2 streams", professional: "4 streams", studio: "8 streams", href: "/live" },
  { id: "podcast_multicam", group: "Podcast Studio", feature: "Multi-Cam Switching & Transcript Cut", requiredTier: "creator", starter: "Locked", creator: "Included", professional: "Included", studio: "Included", href: "/podcast" },
  { id: "transcribe", group: "Podcast Studio", feature: "Transcription Minutes / mo", requiredTier: "starter", starter: "30 min", creator: "300 min", professional: "1,000 min", studio: "4,000 min", href: "/podcast" },
  { id: "shorts_quota", group: "Shorts Factory", feature: "Shorts Exports / mo", requiredTier: "starter", starter: "10 / mo", creator: "50 / mo", professional: "200 / mo", studio: "1,000 / mo", href: "/shorts" },
  { id: "brand_kits", group: "Brand Library", feature: "Brand Kits & Logo Vault", requiredTier: "starter", starter: "Included", creator: "Included", professional: "Included", studio: "Included", href: "/brand" },
  { id: "brand_book", group: "Brand Library", feature: "Living Brand Book & Guardian", requiredTier: "professional", starter: "Locked", creator: "Locked", professional: "Included", studio: "Included", href: "/brand" },
  { id: "direct_publish", group: "Publishing", feature: "Direct Publishing & Scheduler", requiredTier: "creator", starter: "Locked", creator: "Included", professional: "Included", studio: "Included", href: "/publishing" },
  { id: "delivery_pkgs", group: "Delivery", feature: "Client Delivery Packages", requiredTier: "professional", starter: "Locked", creator: "Locked", professional: "Included", studio: "Included", href: "/delivery" },
  { id: "share_passwords", group: "Sharing", feature: "Password & Expiring Share Links", requiredTier: "professional", starter: "Locked", creator: "Locked", professional: "Included", studio: "Included", href: "/projects" },
  { id: "team_seats", group: "Team", feature: "Team Seats", requiredTier: "starter", starter: "1 seat", creator: "2 seats", professional: "5 seats", studio: "25 seats", href: "/team" },
  { id: "custom_roles", group: "Team", feature: "Custom RBAC Roles & Governance", requiredTier: "studio", starter: "Locked", creator: "Locked", professional: "Locked", studio: "Included", href: "/team" },
];

export function getEntitlements(tier: PlanTier = "starter"): PlanEntitlements {
  return ENTITLEMENTS[tier] ?? ENTITLEMENTS.starter;
}
