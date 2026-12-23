import assert from "node:assert/strict";
import test from "node:test";
import {
  SAFE_ERROR_MESSAGES,
  containsInternalLeak,
  sanitizeClientMessage,
} from "../safe-errors.ts";
import { classifyServerError } from "../server/api-error.ts";

const FORBIDDEN_CUSTOMER_TERMS = [
  /supabase/i,
  /postgres(?:ql)?/i,
  /postgrest/i,
  /pgrst\d+/i,
  /42p01|42703|42501|23505/i,
  /migration|2026\d{10}/i,
  /select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from/i,
  /[A-Z][A-Z0-9_]*(?:_KEY|_SECRET|_TOKEN|_PASSWORD|_URL)/,
  /service_role/i,
  /stack\s*trace/i,
  /user_settings_profiles|billing_profiles|podcast_sessions|project_share_links|platform_admins/,
];

function assertSafeCustomerMessage(msg: string, scenario: string) {
  assert.ok(msg.trim().length > 10, `${scenario}: message must be helpful and non-empty`);
  assert.equal(containsInternalLeak(msg), false, `${scenario}: leak detector flagged "${msg}"`);
  for (const re of FORBIDDEN_CUSTOMER_TERMS) {
    assert.equal(re.test(msg), false, `${scenario}: forbidden pattern ${re} matched "${msg}"`);
  }
}

test("All 12 simulated failure scenarios map to safe customer-facing messages", () => {
  const scenarios: Array<{ name: string; input: unknown; expectedCode: keyof typeof SAFE_ERROR_MESSAGES }> = [
    {
      name: "1. Database unavailable",
      input: new Error("ECONNREFUSED postgres://postgres:secret@db.supabase.co:5432"),
      expectedCode: "DB_UNAVAILABLE",
    },
    {
      name: "2. Missing database table",
      input: { code: "42P01", message: 'relation "public.user_settings_profiles" does not exist' },
      expectedCode: "FEATURE_UNAVAILABLE",
    },
    {
      name: "3. Missing database column",
      input: { code: "42703", message: 'column podcast_sessions.version does not exist' },
      expectedCode: "FEATURE_UNAVAILABLE",
    },
    {
      name: "4. Invalid database configuration",
      input: new Error("Could not connect to supabase project URL with SUPABASE_SERVICE_ROLE_KEY"),
      expectedCode: "DB_UNAVAILABLE",
    },
    {
      name: "5. Storage failure",
      input: new Error("Storage bucket user-avatars object not found"),
      expectedCode: "STORAGE_UNAVAILABLE",
    },
    {
      name: "6. Authentication failure",
      input: new Error("JWT expired: unauthorized session"),
      expectedCode: "AUTH_REQUIRED",
    },
    {
      name: "7. Permission failure",
      input: { code: "42501", message: "new row violates row-level security policy for table project_share_links" },
      expectedCode: "PERMISSION_DENIED",
    },
    {
      name: "8. Network timeout",
      input: new Error("fetch failed: request timed out after 10000ms"),
      expectedCode: "NETWORK_TIMEOUT",
    },
    {
      name: "9. Rendering worker unavailable",
      input: new Error("ffmpeg render exited with code 1"),
      expectedCode: "RENDER_FAILED",
    },
    {
      name: "10. Payment provider failure",
      input: new Error("Stripe checkout session failed with sk_live_12345"),
      expectedCode: "PAYMENT_FAILED",
    },
    {
      name: "11. Realtime connection interruption",
      input: new Error("WebSocket network ECONNRESET during subscription"),
      expectedCode: "NETWORK_TIMEOUT",
    },
    {
      name: "12. Unexpected server exception",
      input: new Error("TypeError: Cannot read properties of undefined at handler (/app/route.ts:42:9)"),
      expectedCode: "UNEXPECTED_ERROR",
    },
  ];

  for (const s of scenarios) {
    const code = classifyServerError(s.input);
    assert.equal(code, s.expectedCode, `${s.name}: unexpected code`);
    const entry = SAFE_ERROR_MESSAGES[code];
    assertSafeCustomerMessage(entry.message, s.name);
    assertSafeCustomerMessage(entry.recoveryHint, `${s.name} recoveryHint`);
  }
});

test("Every message in SAFE_ERROR_MESSAGES passes leak checks", () => {
  for (const [code, entry] of Object.entries(SAFE_ERROR_MESSAGES)) {
    assertSafeCustomerMessage(entry.message, code);
    assertSafeCustomerMessage(entry.recoveryHint, `${code} recoveryHint`);
  }
});

test("sanitizeClientMessage strips infrastructure, migration, SQL, env var and stack leaks", () => {
  const dirtyInputs = [
    "Apply migration 20261223000300_platform_settings_team_billing.sql in Supabase",
    "RESEND_API_KEY is missing in environment",
    "relation public.billing_profiles does not exist (42P01)",
    "SELECT * FROM platform_admins WHERE role = 'owner'",
    "Error: boom at Object.fn (src/app/api/foo.ts:12:4)",
    "Postgres schema cache PGRST205 error",
  ];
  for (const dirty of dirtyInputs) {
    assert.equal(containsInternalLeak(dirty), true, `Expected leak detection on: ${dirty}`);
    const cleaned = sanitizeClientMessage(dirty);
    assertSafeCustomerMessage(cleaned, "sanitizeClientMessage");
  }
});

test("sanitizeClientMessage preserves safe user-facing messages", () => {
  const safe = "Please check your internet connection and try again.";
  assert.equal(sanitizeClientMessage(safe), safe);
});
