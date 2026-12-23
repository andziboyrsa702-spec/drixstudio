import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit } from "@/lib/server/platform-admin-auth";

/**
 * Drains pending/retryable transactional outbox rows into `user_notifications`
 * with idempotency deduplication so retries never deliver duplicate notifications.
 */
export async function POST() {
  const auth = await requirePlatformAdmin("notifications.manage");
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  const { data: rows, error } = await admin
    .from("notification_outbox")
    .select("*")
    .in("status", ["pending", "failed"])
    .lte("scheduled_for", new Date().toISOString())
    .lt("attempts", 5)
    .order("scheduled_for", { ascending: true })
    .limit(100);

  if (error) return NextResponse.json({ error: "Could not read notification outbox." }, { status: 500 });

  let delivered = 0;
  let failed = 0;

  for (const row of rows ?? []) {
    const { error: insertErr } = await admin.from("user_notifications").upsert(
      {
        user_id: row.recipient_user_id,
        campaign_id: row.campaign_id,
        notification_type: row.notification_type,
        event_type: row.notification_type,
        title: row.title,
        body: row.body,
        href: row.href,
        idempotency_key: row.idempotency_key,
      },
      { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }
    );

    if (insertErr) {
      failed += 1;
      await admin
        .from("notification_outbox")
        .update({
          status: "failed",
          attempts: (row.attempts ?? 0) + 1,
          last_error: insertErr.message.slice(0, 300),
        })
        .eq("id", row.id);
    } else {
      delivered += 1;
      await admin
        .from("notification_outbox")
        .update({
          status: "delivered",
          attempts: (row.attempts ?? 0) + 1,
          delivered_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", row.id);
    }
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: "notifications.dispatch",
    targetResource: "notification_outbox",
    outcome: "succeeded",
    afterState: { delivered, failed },
  });

  return NextResponse.json({ delivered, failed, inspected: (rows ?? []).length });
}
