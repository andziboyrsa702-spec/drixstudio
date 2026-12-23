import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit } from "@/lib/server/platform-admin-auth";

/**
 * Server-side trial expiration sweep: marks overdue active trials expired
 * and queues an expiry notification so users are never silently charged.
 */
export async function POST() {
  const auth = await requirePlatformAdmin("campaign.pause");
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  const nowIso = new Date().toISOString();
  const { data: expired, error } = await admin
    .from("trial_activations")
    .update({ status: "expired" })
    .eq("status", "active")
    .lte("expires_at", nowIso)
    .select("id, user_id, campaign_id, plan_tier");

  if (error) return NextResponse.json({ error: "Could not process trial expirations." }, { status: 500 });

  const rows = expired ?? [];
  if (rows.length > 0) {
    await admin.from("notification_outbox").upsert(
      rows.map(t => ({
        campaign_id: t.campaign_id,
        recipient_user_id: t.user_id,
        notification_type: "billing",
        title: "Your free trial has ended",
        body: `Your ${t.plan_tier} trial ended. No automatic charge was made. Visit Billing to keep access.`,
        href: "/billing",
        idempotency_key: `trial_expired:${t.id}`,
        scheduled_for: nowIso,
        status: "pending",
      })),
      { onConflict: "idempotency_key", ignoreDuplicates: true }
    );
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: "trials.expire_sweep",
    targetResource: "trial_activations",
    outcome: "succeeded",
    afterState: { expiredCount: rows.length },
  });

  return NextResponse.json({ expired: rows.length });
}
