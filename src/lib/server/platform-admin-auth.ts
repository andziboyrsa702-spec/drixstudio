import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  evaluatePlatformAdminAccess,
  sanitizeAuditMetadata,
  type PlatformAdminRole,
  type PlatformPermission,
} from "@/lib/platform-admin-engine";

export type AuthorizedAdminContext = {
  userId: string;
  email: string;
  role: PlatformAdminRole;
  admin: ReturnType<typeof createAdminClient>;
};

export async function recordAdminAudit(
  admin: ReturnType<typeof createAdminClient>,
  entry: {
    actorId: string | null;
    actorRole: string;
    action: string;
    targetResource: string;
    outcome: "succeeded" | "denied" | "failed";
    beforeState?: unknown;
    afterState?: unknown;
  }
) {
  try {
    await admin.from("admin_audit_events").insert({
      actor_id: entry.actorId,
      actor_role: entry.actorRole,
      action: entry.action.slice(0, 100),
      target_resource: entry.targetResource.slice(0, 160),
      outcome: entry.outcome,
      before_state: sanitizeAuditMetadata(entry.beforeState),
      after_state: sanitizeAuditMetadata(entry.afterState),
    });
  } catch {
    // Do not crash request flow on non-fatal audit logging failure
  }
}

export async function recordSecurityEvent(
  admin: ReturnType<typeof createAdminClient>,
  entry: {
    eventType: string;
    severity?: "info" | "warning" | "high" | "critical";
    actorId?: string | null;
    targetType?: string;
    targetId?: string;
    summary: string;
    metadata?: unknown;
  }
) {
  try {
    await admin.from("security_events").insert({
      event_type: entry.eventType.slice(0, 80),
      severity: entry.severity ?? "info",
      actor_id: entry.actorId ?? null,
      target_type: (entry.targetType ?? "").slice(0, 60),
      target_id: (entry.targetId ?? "").slice(0, 120),
      summary: entry.summary.slice(0, 280),
      metadata: sanitizeAuditMetadata(entry.metadata) ?? {},
    });
  } catch {
    // ignore
  }
}

/**
 * Strictly denies access unless:
 * 1. User has a verified Supabase session.
 * 2. User exists in `public.platform_admins` with `revoked_at IS NULL`.
 * 3. User's current authenticator assurance level is `aal2` (MFA required for admins).
 * 4. User's platform role holds the required granular permission.
 */
export async function requirePlatformAdmin(
  permission?: PlatformPermission
): Promise<{ ok: true; ctx: AuthorizedAdminContext } | { ok: false; response: NextResponse }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Platform administration service is not configured." }, { status: 503 }),
    };
  }

  const { data: row, error } = await admin
    .from("platform_admins")
    .select("user_id, role, mfa_required, revoked_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205" || error.message?.includes("platform_admins")) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Platform administration schema is not migrated yet.", migrationPending: true },
          { status: 503 }
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json({ error: "Authorization check failed." }, { status: 500 }),
    };
  }

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const decision = evaluatePlatformAdminAccess({
    role: row?.role,
    revokedAt: row?.revoked_at,
    mfaRequired: row?.mfa_required ?? true,
    aalLevel: assurance?.currentLevel ?? null,
    permission,
  });

  if (!decision.allowed) {
    await recordSecurityEvent(admin, {
      eventType: "admin.access_denied",
      severity: decision.reason === "not_admin" ? "warning" : "high",
      actorId: user.id,
      targetType: "admin_api",
      targetId: permission ?? "admin_access",
      summary: `Denied platform admin access (${decision.reason})`,
    });
    const status = decision.reason === "mfa_required" ? 403 : 403;
    const message =
      decision.reason === "mfa_required"
        ? "Multi-factor authentication (AAL2) is required for platform administrators."
        : decision.reason === "revoked"
          ? "Administrator privileges have been revoked."
          : "Forbidden: insufficient platform administrator permissions.";
    return {
      ok: false,
      response: NextResponse.json({ error: message, reason: decision.reason }, { status }),
    };
  }

  return {
    ok: true,
    ctx: {
      userId: user.id,
      email: user.email ?? "",
      role: decision.role,
      admin,
    },
  };
}
