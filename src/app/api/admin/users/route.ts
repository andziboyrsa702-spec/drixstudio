import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit, recordSecurityEvent } from "@/lib/server/platform-admin-auth";
import { isTrialAndCampaignActive } from "@/lib/trial-engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const auth = await requirePlatformAdmin("users.view");
  if (!auth.ok) return auth.response;
  const { admin } = auth.ctx;

  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  const [{ data: profiles }, { data: subs }, { data: controls }, { data: trials }] = await Promise.all([
    admin.from("profiles").select("id, display_name, updated_at").limit(200),
    admin.from("subscriptions").select("user_id, plan_tier, status, current_period_end"),
    admin.from("platform_account_controls").select("user_id, status, reason, suspended_at"),
    admin.from("trial_activations").select("id, user_id, plan_tier, status, expires_at, campaign_id, platform_campaigns(status)").eq("status", "active"),
  ]);

  const subMap = new Map((subs ?? []).map(s => [s.user_id, s]));
  const ctrlMap = new Map((controls ?? []).map(c => [c.user_id, c]));
  // Show genuinely active trials first; flag orphaned active rows from ended/cancelled campaigns so admin can clean them up!
  const trialMap = new Map<string, { id: string; plan_tier: string; status: string; expires_at: string; isOrphaned: boolean }>();
  for (const t of trials ?? []) {
    const campStatus = Array.isArray(t.platform_campaigns)
      ? t.platform_campaigns[0]?.status
      : (t.platform_campaigns as { status?: string } | null)?.status;
    const trulyActive = isTrialAndCampaignActive(t);
    if (!trialMap.has(t.user_id) || trulyActive) {
      trialMap.set(t.user_id, {
        id: t.id,
        plan_tier: t.plan_tier,
        status: t.status,
        expires_at: t.expires_at,
        isOrphaned: !trulyActive && (campStatus === "completed" || campStatus === "cancelled"),
      });
    }
  }

  // Strictly excludes passwords, auth secrets, private project media and creative content.
  const users = (profiles ?? [])
    .map(p => ({
      id: p.id,
      displayName: p.display_name || "Unnamed User",
      updatedAt: p.updated_at,
      accountStatus: ctrlMap.get(p.id)?.status ?? "active",
      suspensionReason: ctrlMap.get(p.id)?.reason ?? "",
      planTier: subMap.get(p.id)?.plan_tier ?? "starter",
      subscriptionStatus: subMap.get(p.id)?.status ?? "free",
      activeTrial: trialMap.get(p.id) ?? null,
    }))
    .filter(u => !q || u.displayName.toLowerCase().includes(q) || u.id.toLowerCase().includes(q) || u.planTier.includes(q));

  return NextResponse.json({ users }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const auth = await requirePlatformAdmin("users.suspend");
  if (!auth.ok) return auth.response;
  const { admin, userId: actorId, role } = auth.ctx;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const targetUserId = typeof body.userId === "string" ? body.userId : "";
  const action =
    body.action === "suspend"
      ? "suspend"
      : body.action === "restore"
        ? "restore"
        : body.action === "revoke_trial"
          ? "revoke_trial"
          : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";

  if (!UUID.test(targetUserId) || !action) {
    return NextResponse.json({ error: "Valid userId and action (suspend|restore|revoke_trial) required." }, { status: 400 });
  }

  // Per-user instant trial revocation (fixes users stuck on Studio/Pro trials)
  if (action === "revoke_trial") {
    const nowIso = new Date().toISOString();
    const { data: revoked, error: revokeErr } = await admin
      .from("trial_activations")
      .update({ status: "revoked", cancelled_at: nowIso, revoked_by: actorId })
      .eq("user_id", targetUserId)
      .eq("status", "active")
      .select("id, campaign_id, plan_tier");

    if (revokeErr) {
      return NextResponse.json({ error: "Could not end this user's active trial." }, { status: 500 });
    }

    const revokedRows = revoked ?? [];
    for (const t of revokedRows) {
      const tierLabel = String(t.plan_tier).charAt(0).toUpperCase() + String(t.plan_tier).slice(1);
      await admin.from("user_notifications").upsert(
        {
          user_id: targetUserId,
          campaign_id: t.campaign_id,
          notification_type: "billing",
          event_type: "trial_ended",
          title: `Your ${tierLabel} trial has ended`,
          body: "Your account has returned to the Starter plan. No automatic charge occurred. Upgrade anytime under Billing.",
          href: "/billing",
          idempotency_key: `trial_revoked:${t.id}`,
        },
        { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }
      );
    }

    await recordAdminAudit(admin, {
      actorId,
      actorRole: role,
      action: "users.revoke_trial",
      targetResource: `user:${targetUserId}`,
      outcome: "succeeded",
      afterState: { revokedCount: revokedRows.length, reason },
    });

    return NextResponse.json({ updated: true, revokedCount: revokedRows.length });
  }

  if (targetUserId === actorId) {
    return NextResponse.json({ error: "Administrators cannot suspend their own account." }, { status: 400 });
  }

  const status = action === "suspend" ? "suspended" : "active";
  const { error } = await admin.from("platform_account_controls").upsert(
    {
      user_id: targetUserId,
      status,
      reason,
      updated_by: actorId,
      suspended_at: status === "suspended" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) return NextResponse.json({ error: "Could not update account status." }, { status: 500 });

  await recordSecurityEvent(admin, {
    eventType: `account.${status}`,
    severity: status === "suspended" ? "warning" : "info",
    actorId,
    targetType: "user",
    targetId: targetUserId,
    summary: `Account ${status} by platform administrator`,
    metadata: { reason },
  });
  await recordAdminAudit(admin, {
    actorId,
    actorRole: role,
    action: `users.${status}`,
    targetResource: `user:${targetUserId}`,
    outcome: "succeeded",
    afterState: { status, reason },
  });

  return NextResponse.json({ updated: true, status });
}
