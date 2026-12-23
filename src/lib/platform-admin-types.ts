// Browser-safe types and role/permission definitions for DRIX STUDIO Platform Admin.

export type PlatformAdminRole =
  | "platform_owner"
  | "security_admin"
  | "platform_admin"
  | "campaign_manager"
  | "customer_support"
  | "finance_admin"
  | "read_only_auditor";

export type PlatformPermission =
  | "campaign.create"
  | "campaign.publish"
  | "campaign.pause"
  | "notifications.manage"
  | "users.view"
  | "users.suspend"
  | "billing.view"
  | "billing.manage"
  | "security.view"
  | "security.respond"
  | "audit.view"
  | "feature_flags.manage";

export type CampaignType =
  | "trial_7d"
  | "trial_custom"
  | "limited_offer"
  | "discount"
  | "feature_announcement"
  | "product_launch"
  | "educational"
  | "maintenance"
  | "promo_offer";

export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "paused"
  | "completed"
  | "cancelled";

export const PLATFORM_ROLE_LABELS: Record<PlatformAdminRole, string> = {
  platform_owner: "Platform Owner",
  security_admin: "Security Administrator",
  platform_admin: "Platform Administrator",
  campaign_manager: "Campaign Manager",
  customer_support: "Customer Support",
  finance_admin: "Finance Administrator",
  read_only_auditor: "Read-Only Auditor",
};

export const PLATFORM_ROLE_PERMISSIONS: Record<PlatformAdminRole, PlatformPermission[]> = {
  platform_owner: [
    "campaign.create", "campaign.publish", "campaign.pause", "notifications.manage",
    "users.view", "users.suspend", "billing.view", "billing.manage",
    "security.view", "security.respond", "audit.view", "feature_flags.manage",
  ],
  security_admin: [
    "users.view", "users.suspend", "security.view", "security.respond", "audit.view",
  ],
  platform_admin: [
    "campaign.create", "campaign.publish", "campaign.pause", "notifications.manage",
    "users.view", "users.suspend", "billing.view", "security.view", "audit.view", "feature_flags.manage",
  ],
  campaign_manager: [
    "campaign.create", "campaign.publish", "campaign.pause", "notifications.manage",
  ],
  customer_support: [
    "users.view",
  ],
  finance_admin: [
    "users.view", "billing.view", "billing.manage", "audit.view",
  ],
  read_only_auditor: [
    "audit.view", "security.view",
  ],
};

export const CAMPAIGN_TYPES: ReadonlyArray<{ id: CampaignType; label: string }> = [
  { id: "trial_7d", label: "7-Day Free Trial" },
  { id: "trial_custom", label: "Custom-Duration Trial" },
  { id: "limited_offer", label: "Limited-Time Offer" },
  { id: "discount", label: "Discount Campaign" },
  { id: "feature_announcement", label: "Feature Announcement" },
  { id: "product_launch", label: "Product Launch" },
  { id: "educational", label: "Educational Campaign" },
  { id: "maintenance", label: "Maintenance Notice" },
  { id: "promo_offer", label: "Special Promotional Offer" },
];
