// Pure platform-admin authorization, audit sanitization & campaign analytics engine.

import {
  PLATFORM_ROLE_PERMISSIONS,
  type CampaignStatus,
  type PlatformAdminRole,
  type PlatformPermission,
} from "./platform-admin-types.ts";

export {
  CAMPAIGN_TYPES,
  PLATFORM_ROLE_LABELS,
  PLATFORM_ROLE_PERMISSIONS,
  type CampaignStatus,
  type CampaignType,
  type PlatformAdminRole,
  type PlatformPermission,
} from "./platform-admin-types.ts";

export function isPlatformAdminRole(value: unknown): value is PlatformAdminRole {
  return typeof value === "string" && Object.hasOwn(PLATFORM_ROLE_PERMISSIONS, value);
}

/**
 * Deny-by-default authorization evaluator.
 * Revoked administrators or unverified MFA (when required) ALWAYS fail closed.
 */
export function evaluatePlatformAdminAccess(input: {
  role: unknown;
  revokedAt?: string | null;
  mfaRequired?: boolean;
  aalLevel?: string | null;
  permission?: PlatformPermission;
}): { allowed: true; role: PlatformAdminRole } | { allowed: false; reason: "not_admin" | "revoked" | "mfa_required" | "forbidden" } {
  if (!isPlatformAdminRole(input.role)) {
    return { allowed: false, reason: "not_admin" };
  }
  if (input.revokedAt) {
    return { allowed: false, reason: "revoked" };
  }
  if (input.mfaRequired !== false && input.aalLevel !== "aal2") {
    return { allowed: false, reason: "mfa_required" };
  }
  if (input.permission && !PLATFORM_ROLE_PERMISSIONS[input.role].includes(input.permission)) {
    return { allowed: false, reason: "forbidden" };
  }
  return { allowed: true, role: input.role };
}

const ALLOWED_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  draft: ["scheduled", "active", "cancelled"],
  scheduled: ["active", "paused", "cancelled", "draft"],
  active: ["paused", "completed", "cancelled"],
  paused: ["active", "completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function canTransitionCampaignStatus(from: CampaignStatus, to: CampaignStatus): boolean {
  return from === to || (ALLOWED_TRANSITIONS[from]?.includes(to) ?? false);
}

const SENSITIVE_KEYS = /password|secret|token|cookie|authorization|service_role|api_key|stream_key/i;

export function sanitizeAuditMetadata(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.test(k)) {
      out[k] = "[redacted]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = sanitizeAuditMetadata(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export type CampaignFunnelMetrics = {
  eligible: number;
  sent: number;
  delivered: number;
  failed: number;
  viewed: number;
  activated: number;
  converted: number;
  deliveryRatePct: number | null;
  activationRatePct: number | null;
  conversionRatePct: number | null;
};

/**
 * Strictly separates Eligible, Sent, Delivered, Viewed, Activated and Converted.
 * Never treats a sent notification as viewed and never divides by zero.
 */
export function computeCampaignFunnel(counts: {
  eligible: number;
  sent: number;
  delivered: number;
  failed: number;
  viewed: number;
  activated: number;
  converted: number;
}): CampaignFunnelMetrics {
  const safe = (n: number) => Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
  const eligible = safe(counts.eligible);
  const sent = safe(counts.sent);
  const delivered = safe(counts.delivered);
  const failed = safe(counts.failed);
  const viewed = safe(counts.viewed);
  const activated = safe(counts.activated);
  const converted = safe(counts.converted);
  const pct = (num: number, den: number) => (den > 0 ? Number(((num / den) * 100).toFixed(1)) : null);

  return {
    eligible,
    sent,
    delivered,
    failed,
    viewed,
    activated,
    converted,
    deliveryRatePct: pct(delivered, sent),
    activationRatePct: pct(activated, viewed > 0 ? viewed : delivered),
    conversionRatePct: pct(converted, activated),
  };
}
