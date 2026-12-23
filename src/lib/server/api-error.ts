// Server-side error classifier & safe HTTP response builder.
// Keeps technical details in server logs ONLY — never leaks infrastructure, SQL, table names,
// environment variables, or stack traces to customer-facing API responses.

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { SAFE_ERROR_MESSAGES, type SafeErrorResponse } from "../safe-errors.ts";

const REDACT_RE = /(bearer\s+[a-z0-9._-]+|sk_(?:live|test)_[a-z0-9]+|eyJ[a-zA-Z0-9._-]+)/gi;

export function classifyServerError(error: unknown): keyof typeof SAFE_ERROR_MESSAGES {
  if (!error) return "UNEXPECTED_ERROR";
  const errObj = typeof error === "object" ? (error as { code?: string; message?: string; name?: string }) : null;
  const code = String(errObj?.code ?? "");
  const msg = String(errObj?.message ?? (typeof error === "string" ? error : "")).toLowerCase();

  // Missing table / missing column / schema cache -> Feature temporarily unavailable
  if (code === "42P01" || code === "42703" || code === "PGRST205" || /does not exist|schema cache|not migrated/i.test(msg)) {
    return "FEATURE_UNAVAILABLE";
  }
  if (code === "42501" || /permission denied|row-level security|forbidden/i.test(msg)) {
    return "PERMISSION_DENIED";
  }
  if (/jwt|not authenticated|sign in required|unauthorized/i.test(msg)) {
    return "AUTH_REQUIRED";
  }
  if (/timeout|timed out|abort|econnreset|fetch failed|network/i.test(msg)) {
    return "NETWORK_TIMEOUT";
  }
  if (/bucket|storage|object not found/i.test(msg)) {
    return "STORAGE_UNAVAILABLE";
  }
  if (/stripe|payment|checkout|invoice/i.test(msg)) {
    return "PAYMENT_FAILED";
  }
  if (/ffmpeg|render|encode/i.test(msg)) {
    return "RENDER_FAILED";
  }
  if (/connect|econnrefused|database|postgres|supabase|sql/i.test(msg)) {
    return "DB_UNAVAILABLE";
  }
  return "UNEXPECTED_ERROR";
}

function redactLogText(input: string): string {
  return input.replace(REDACT_RE, "[REDACTED]").slice(0, 600);
}

export function safeErrorResponse(
  code: keyof typeof SAFE_ERROR_MESSAGES,
  internalError?: unknown,
  overrideStatus?: number
): NextResponse<SafeErrorResponse> {
  const entry = SAFE_ERROR_MESSAGES[code] ?? SAFE_ERROR_MESSAGES.UNEXPECTED_ERROR;
  const requestId = randomUUID();

  if (internalError !== undefined) {
    const rawDetail =
      internalError instanceof Error
        ? `${internalError.name}: ${internalError.message}`
        : typeof internalError === "object"
          ? JSON.stringify(internalError)
          : String(internalError);
    // Log redacted diagnostic strictly on the server
    console.error(
      JSON.stringify({
        level: "error",
        requestId,
        code,
        category: entry.category,
        detail: redactLogText(rawDetail),
        env: process.env.NODE_ENV || "production",
      })
    );
  }

  return NextResponse.json(
    {
      error: entry.message,
      code,
      category: entry.category,
      requestId,
      retryable: entry.retryable,
      recoveryHint: entry.recoveryHint,
    },
    {
      status: overrideStatus ?? entry.status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export function handleClassifiedError(error: unknown): NextResponse<SafeErrorResponse> {
  return safeErrorResponse(classifyServerError(error), error);
}
