// Centralised customer-safe error classification & message dictionary.
// Zero Node.js imports — safe for both server routes and client components.

export type SafeErrorCategory =
  | "authentication"
  | "permission"
  | "validation"
  | "upload"
  | "storage"
  | "database"
  | "network"
  | "rendering"
  | "payment"
  | "publishing"
  | "background_job"
  | "unexpected";

export type SafeErrorResponse = {
  error: string;
  code: string;
  category: SafeErrorCategory;
  requestId: string;
  retryable: boolean;
  recoveryHint: string;
};

export const SAFE_ERROR_MESSAGES: Record<
  string,
  { category: SafeErrorCategory; status: number; message: string; recoveryHint: string; retryable: boolean }
> = {
  AUTH_REQUIRED: {
    category: "authentication",
    status: 401,
    message: "Please sign in to continue.",
    recoveryHint: "Sign in with your account and try again.",
    retryable: false,
  },
  AUTH_UNAVAILABLE: {
    category: "authentication",
    status: 503,
    message: "Sign-in is temporarily unavailable. Please try again shortly.",
    recoveryHint: "Wait a moment and retry signing in.",
    retryable: true,
  },
  PERMISSION_DENIED: {
    category: "permission",
    status: 403,
    message: "You don't have permission to perform this action.",
    recoveryHint: "Ask your workspace owner if you need access.",
    retryable: false,
  },
  VALIDATION_FAILED: {
    category: "validation",
    status: 400,
    message: "Please check the information you entered and try again.",
    recoveryHint: "Review highlighted fields and resubmit.",
    retryable: false,
  },
  UPLOAD_FAILED: {
    category: "upload",
    status: 400,
    message: "Your file couldn't be uploaded. Please try again.",
    recoveryHint: "Confirm the file format and size, then retry.",
    retryable: true,
  },
  STORAGE_UNAVAILABLE: {
    category: "storage",
    status: 503,
    message: "File storage is temporarily unavailable. Please try again later.",
    recoveryHint: "Keep your original file locally and retry shortly.",
    retryable: true,
  },
  DB_UNAVAILABLE: {
    category: "database",
    status: 503,
    message: "We're having trouble connecting right now. Please try again shortly.",
    recoveryHint: "Your work has not been confirmed as saved.",
    retryable: true,
  },
  FEATURE_UNAVAILABLE: {
    category: "database",
    status: 503,
    message: "This feature is temporarily unavailable. Please try again later.",
    recoveryHint: "Other studio features remain available.",
    retryable: true,
  },
  DB_WRITE_FAILED: {
    category: "database",
    status: 500,
    message: "We couldn't complete that request. Your work has not been confirmed as saved.",
    recoveryHint: "Wait a moment and save again.",
    retryable: true,
  },
  NETWORK_TIMEOUT: {
    category: "network",
    status: 504,
    message: "The connection was interrupted. Please check your internet connection and try again.",
    recoveryHint: "Reconnect to the internet and retry.",
    retryable: true,
  },
  RENDER_FAILED: {
    category: "rendering",
    status: 500,
    message: "We couldn't complete your export. Your project is still available.",
    recoveryHint: "Review your export settings and try again.",
    retryable: true,
  },
  WORKER_UNAVAILABLE: {
    category: "background_job",
    status: 503,
    message: "This task couldn't be processed right now. Please try again.",
    recoveryHint: "Retry in a few moments.",
    retryable: true,
  },
  PAYMENT_FAILED: {
    category: "payment",
    status: 502,
    message: "We couldn't process your payment. Please check your payment details or try again.",
    recoveryHint: "Verify your billing information before retrying.",
    retryable: true,
  },
  PUBLISHING_FAILED: {
    category: "publishing",
    status: 502,
    message: "We couldn't complete this publication right now. Please try again.",
    recoveryHint: "Verify your connected account and try again.",
    retryable: true,
  },
  REALTIME_INTERRUPTED: {
    category: "network",
    status: 503,
    message: "Live updates were briefly interrupted. Reconnecting automatically.",
    recoveryHint: "You can continue reviewing; refresh if updates pause.",
    retryable: true,
  },
  UNEXPECTED_ERROR: {
    category: "unexpected",
    status: 500,
    message: "Something went wrong on our side. Please try again shortly.",
    recoveryHint: "If this continues, contact support.",
    retryable: true,
  },
};

const INTERNAL_LEAK_PATTERNS: RegExp[] = [
  /\bsupabase\b/i,
  /\bpostgres(?:ql)?\b/i,
  /\bpostgrest\b/i,
  /\bpgrst\d+\b/i,
  /\b42p01\b|\b42703\b|\b42501\b|\b23505\b/i,
  /\bmigration\b|\b2026\d{10}\b/i,
  /\bschema cache\b/i,
  /\bselect\s+.+\s+from\b|\binsert\s+into\b|\bupdate\s+.+\s+set\b|\bdelete\s+from\b/i,
  /\b[A-Z][A-Z0-9_]*(?:_KEY|_SECRET|_TOKEN|_PASSWORD|_URL)\b/,
  /\bservice_role\b/i,
  /\bstack\s*trace\b|\bat\s+\S+\s*\([^)]+:\d+:\d+\)/i,
  /\b(?:user_settings_profiles|billing_profiles|podcast_sessions|shorts_batch_jobs|shorts_series_presets|podcast_episodes|project_share_links|platform_admins|trial_activations|notification_outbox|admin_audit_events)\b/i,
];

export function containsInternalLeak(text: string): boolean {
  if (!text) return false;
  return INTERNAL_LEAK_PATTERNS.some(re => re.test(text));
}

/**
 * Defense-in-depth sanitizer for client display.
 * Primary sanitization MUST happen on the server via `safeErrorJson()`.
 */
export function sanitizeClientMessage(raw: unknown, fallback = "We couldn't complete that request. Please try again."): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 260) return fallback;
  if (containsInternalLeak(trimmed)) return fallback;
  return trimmed;
}
