// Cryptographic sharing, password protection & access-evaluation engine.
// Never stores or returns reusable raw tokens in persistent records.

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export type ShareAccessType =
  | "restricted"
  | "workspace"
  | "anyone_with_link"
  | "client_review"
  | "public_preview";

export type SharePermission = "view" | "comment" | "review" | "edit";

export const SHARE_ACCESS_TYPES: ReadonlyArray<{ id: ShareAccessType; label: string; description: string }> = [
  { id: "restricted", label: "Restricted", description: "Only explicitly invited collaborators or named emails." },
  { id: "workspace", label: "Workspace members", description: "Authenticated members of this workspace." },
  { id: "anyone_with_link", label: "Anyone with the link", description: "Controlled link-based access with your chosen permission." },
  { id: "client_review", label: "Client review", description: "External review-only portal with feedback and approvals." },
  { id: "public_preview", label: "Public preview", description: "Read-only preview of approved content." },
];

export const SHARE_PERMISSIONS: ReadonlyArray<{ id: SharePermission; label: string }> = [
  { id: "view", label: "Can view" },
  { id: "comment", label: "Can comment" },
  { id: "review", label: "Can review & approve" },
  { id: "edit", label: "Can edit" },
];

export function generateShareToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashShareToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function hashSharePassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifySharePassword(password: string, salt: string | null | undefined, expectedHash: string | null | undefined): boolean {
  if (!salt || !expectedHash || !password) return false;
  try {
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, "hex");
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function normalizeAllowedEmails(input: unknown): string[] {
  if (!Array.isArray(input) && typeof input !== "string") return [];
  const list = typeof input === "string" ? input.split(/[,\s;]+/) : input.map(String);
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return Array.from(
    new Set(
      list
        .map(v => v.trim().toLowerCase())
        .filter(v => emailRe.test(v) && v.length <= 320)
    )
  ).slice(0, 50);
}

export type ShareLinkPolicyInput = {
  revokedAt?: string | null;
  expiresAt?: string | null;
  accessType: ShareAccessType;
  permission: SharePermission;
  allowedEmails?: string[];
  hasPassword: boolean;
  allowDownloads: boolean;
  allowComments: boolean;
};

export type ShareAccessEvaluation =
  | { allowed: true; effectivePermission: SharePermission; canDownload: boolean; canComment: boolean; canApprove: boolean }
  | { allowed: false; reason: "revoked" | "expired" | "email_restricted" | "password_required" };

export function evaluateShareAccess(
  policy: ShareLinkPolicyInput,
  ctx: { nowMs?: number; email?: string | null; passwordVerified?: boolean } = {}
): ShareAccessEvaluation {
  if (policy.revokedAt) return { allowed: false, reason: "revoked" };
  const now = ctx.nowMs ?? Date.now();
  if (policy.expiresAt && new Date(policy.expiresAt).getTime() < now) {
    return { allowed: false, reason: "expired" };
  }
  const allowlist = (policy.allowedEmails ?? []).map(e => e.toLowerCase());
  if (policy.accessType === "restricted" || allowlist.length > 0) {
    const email = (ctx.email ?? "").trim().toLowerCase();
    if (!email || !allowlist.includes(email)) {
      return { allowed: false, reason: "email_restricted" };
    }
  }
  if (policy.hasPassword && !ctx.passwordVerified) {
    return { allowed: false, reason: "password_required" };
  }
  // Never silently escalate public previews beyond view
  const effectivePermission: SharePermission =
    policy.accessType === "public_preview" ? "view" : policy.permission;

  return {
    allowed: true,
    effectivePermission,
    canDownload: policy.allowDownloads,
    canComment: policy.allowComments && ["comment", "review", "edit"].includes(effectivePermission),
    canApprove: ["review", "edit"].includes(effectivePermission) || policy.accessType === "client_review",
  };
}

// Single-instance sliding-window rate-limit guard (complements CDN/edge rate limits)
const buckets = new Map<string, number[]>();

export function checkShareRateLimit(key: string, maxRequests = 30, windowMs = 60_000, nowMs = Date.now()): boolean {
  const arr = (buckets.get(key) ?? []).filter(ts => nowMs - ts < windowMs);
  if (arr.length >= maxRequests) {
    buckets.set(key, arr);
    return false;
  }
  arr.push(nowMs);
  buckets.set(key, arr);
  if (buckets.size > 2000) {
    const firstKey = buckets.keys().next().value;
    if (firstKey) buckets.delete(firstKey);
  }
  return true;
}
