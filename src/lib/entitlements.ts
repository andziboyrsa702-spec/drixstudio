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
  };
  capabilities: {
    aiAssist: boolean;
    shortsFactory: boolean;
    brandLibrary: boolean;
    advancedAudioDsp: boolean;
    multiCamPodcast: boolean;
    teamCollaboration: boolean;
    directPublishing: boolean;
  };
};

const GB = 1024 * 1024 * 1024;

export const ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  starter: {
    id: "starter",
    name: "Starter",
    monthlyUsd: 0,
    tagline: "Core editing workspace for solo production testing and early projects.",
    limits: {
      maxProjects: 5,
      storageBytes: 5 * GB,
      maxExportResolution: "1080p",
      renderMinutesPerMonth: 60,
      transcriptionMinutesPerMonth: 30,
      shortsPerMonth: 10,
      teamSeats: 1
    },
    capabilities: {
      aiAssist: false,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: false,
      teamCollaboration: false,
      directPublishing: false
    }
  },
  creator: {
    id: "creator",
    name: "Creator",
    monthlyUsd: 29,
    tagline: "Full editing, captions, Shorts Factory and brand kits for regular publishing.",
    limits: {
      maxProjects: 50,
      storageBytes: 100 * GB,
      maxExportResolution: "1440p",
      renderMinutesPerMonth: 300,
      transcriptionMinutesPerMonth: 300,
      shortsPerMonth: 50,
      teamSeats: 2
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: false,
      directPublishing: true
    }
  },
  professional: {
    id: "professional",
    name: "Professional",
    monthlyUsd: 79,
    tagline: "4K UHD delivery, full audio mastering suite and multi-cam podcast production.",
    limits: {
      maxProjects: null,
      storageBytes: 500 * GB,
      maxExportResolution: "4k",
      renderMinutesPerMonth: 1200,
      transcriptionMinutesPerMonth: 1000,
      shortsPerMonth: 200,
      teamSeats: 5
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: true,
      directPublishing: true
    }
  },
  studio: {
    id: "studio",
    name: "Studio",
    monthlyUsd: 199,
    tagline: "Multi-workspace production company infrastructure with shared brand & media libraries.",
    limits: {
      maxProjects: null,
      storageBytes: 2048 * GB,
      maxExportResolution: "4k",
      renderMinutesPerMonth: 5000,
      transcriptionMinutesPerMonth: 4000,
      shortsPerMonth: 1000,
      teamSeats: 25
    },
    capabilities: {
      aiAssist: true,
      shortsFactory: true,
      brandLibrary: true,
      advancedAudioDsp: true,
      multiCamPodcast: true,
      teamCollaboration: true,
      directPublishing: true
    }
  }
};

export function getEntitlements(tier: PlanTier = "starter"): PlanEntitlements {
  return ENTITLEMENTS[tier] ?? ENTITLEMENTS.starter;
}
