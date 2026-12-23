import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit } from "@/lib/server/platform-admin-auth";

/**
 * Server-side trial cleanup & expiration sweep:
 * 1. Marks overdue active trials as `expired`.
 * 2. Revokes orphaned `active` trials belonging to `completed` or `cancelled` campaigns
 *    (so nobody stays stuck on Studio/Pro after an admin ended a campaign).
 * 3. Sends idempotent in-app notifications using real `user_notifications` schema columns.
 */
export async function POST() {
  const auth = await requirePlatformAdmin("campaign.pause");
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  const nowIso = new Date().toISOString();

  // 1. Expire trials past expires_at
  const { data: expired, error: expErr } = await admin
    .from("trial_activations")
    .update({ status: "expired" })
    .eq("status", "active")
    .lte("expires_at", nowIso)
    .select("id, user_id, campaign_id, plan_tier");

  if (expErr) return NextResponse.json({ error: "Could not process trial expirations." }, { status: 500 });

  // 2. Find & revoke orphaned active trials from completed/cancelled campaigns
  const { data: endedCampaigns } = await admin
    .from("platform_campaigns")
    .select("id")
    .in("status", ["completed", "cancelled"]);

  let orphanedRevoked: Array<{ id: string; user_id: string; campaign_id: string; plan_tier: string }> = [];
  const endedIds = (endedCampaigns ?? []).map(c => c.id);
  if (endedIds.length > 0) {
    const { data: revoked } = await admin
      .from("trial_activations")
      .update({ status: "revoked", cancelled_at: nowIso, revoked_by: userId })
      .in("campaign_id", endedIds)
      .eq("status", "active")
      .select("id, user_id, campaign_id, plan_tier");
    orphanedRevoked = revoked ?? [];
  }

  const allEnded = [...(expired ?? []), ...orphanedRevoked];
  for (const t of allEnded) {
    const tierLabel = String(t.plan_tier).charAt(0).toUpperCase() + String(t.plan_tier).slice(1);
    const idemp = `trial_ended:${t.id}`;
    await admin.from("user_notifications").upsert(
      {
        user_id: t.user_id,
        campaign_id: t.campaign_id,
        notification_type: "billing",
        event_type: "trial_ended",
        title: `Your ${tierLabel} trial has ended`,
        body: "Your account has returned to the Starter plan. No automatic charge occurred. Visit Billing to upgrade anytime.",
        href: "/billing",
        idempotency_key: idemp,
      },
      { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }
    );
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: "trials.expire_sweep",
    targetResource: "trial_activations",
    outcome: "succeeded",
    afterState: { expiredCount: (expired ?? []).length, orphanedRevokedCount: orphanedRevoked.length },
  });

  return NextResponse.json({
    expired: (expired ?? []).length,
    revokedOrphaned: orphanedRevoked.length,
    totalEnded: allEnded.length,
  });
}
