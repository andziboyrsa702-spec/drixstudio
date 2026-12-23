import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit } from "@/lib/server/platform-admin-auth";
import {
  canTransitionCampaignStatus,
  type CampaignStatus,
} from "@/lib/platform-admin-engine";
import { buildNotificationIdempotencyKey } from "@/lib/trial-engine";
import { safeErrorResponse } from "@/lib/server/api-error";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_TYPES = [
  "trial_7d", "trial_custom", "limited_offer", "discount",
  "feature_announcement", "product_launch", "educational", "maintenance", "promo_offer",
];
const VALID_STATUSES: CampaignStatus[] = ["draft", "scheduled", "active", "paused", "completed", "cancelled"];

export async function POST(request: Request) {
  const auth = await requirePlatformAdmin("campaign.create");
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 140) : "";
  const headline = typeof body.headline === "string" ? body.headline.trim().slice(0, 160) : "";
  const campaignType = VALID_TYPES.includes(String(body.campaign_type)) ? String(body.campaign_type) : "trial_7d";
  const trialTier = ["creator", "professional", "studio"].includes(String(body.trial_plan_tier))
    ? String(body.trial_plan_tier)
    : null;
  const trialDurationDays = campaignType === "trial_7d"
    ? 7
    : Math.max(1, Math.min(30, Math.round(Number(body.trial_duration_days) || 7)));

  if (!name || !headline) {
    return NextResponse.json({ error: "Campaign name and headline are required." }, { status: 400 });
  }

  const startsAt = typeof body.starts_at === "string" && body.starts_at.trim()
    ? new Date(body.starts_at).toISOString()
    : new Date().toISOString();
  const endsAt = typeof body.ends_at === "string" && body.ends_at.trim()
    ? new Date(body.ends_at).toISOString()
    : null;

  const { data, error } = await admin
    .from("platform_campaigns")
    .insert({
      name,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "",
      campaign_type: campaignType,
      status: "draft",
      headline,
      body: typeof body.body === "string" ? body.body.trim().slice(0, 4000) : "",
      image_url: typeof body.image_url === "string" ? body.image_url.trim().slice(0, 500) : "",
      cta_label: typeof body.cta_label === "string" && body.cta_label.trim() ? body.cta_label.trim().slice(0, 60) : "Activate Offer",
      cta_href: typeof body.cta_href === "string" && body.cta_href.trim().startsWith("/") ? body.cta_href.trim().slice(0, 240) : "/billing",
      target_audience: ["all_users", "all_free", "starter_only", "specific_users", "returning_users"].includes(String(body.target_audience))
        ? String(body.target_audience)
        : "all_free",
      trial_plan_tier: trialTier,
      trial_duration_days: trialDurationDays,
      allow_repeat_activation: body.allow_repeat_activation === true,
      max_activations: Number(body.max_activations) > 0 ? Math.floor(Number(body.max_activations)) : null,
      requires_payment_method: body.requires_payment_method === true,
      renewal_disclosure: typeof body.renewal_disclosure === "string" && body.renewal_disclosure.trim()
        ? body.renewal_disclosure.trim().slice(0, 400)
        : "No automatic charge occurs when this trial ends.",
      starts_at: startsAt,
      ends_at: endsAt,
      created_by: userId,
    })
    .select("*")
    .single();

  if (error || !data) {
    return safeErrorResponse("DB_WRITE_FAILED", error ?? new Error("Campaign creation failed."), 400);
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: "campaign.create",
    targetResource: `campaign:${data.id}`,
    outcome: "succeeded",
    afterState: { name: data.name, type: data.campaign_type, status: data.status },
  });

  return NextResponse.json({ campaign: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const nextStatus = body.status as CampaignStatus | undefined;
  if (!UUID.test(id) || !nextStatus || !VALID_STATUSES.includes(nextStatus)) {
    return NextResponse.json({ error: "Valid campaign ID and status required." }, { status: 400 });
  }

  const neededPerm = nextStatus === "paused" || nextStatus === "cancelled" || nextStatus === "completed"
    ? "campaign.pause"
    : "campaign.publish";
  const auth = await requirePlatformAdmin(neededPerm);
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  const { data: existing } = await admin.from("platform_campaigns").select("*").eq("id", id).maybeSingle();
  if (!existing) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });

  if (!canTransitionCampaignStatus(existing.status as CampaignStatus, nextStatus)) {
    return NextResponse.json({ error: `Cannot transition campaign from "${existing.status}" to "${nextStatus}".` }, { status: 409 });
  }

  const { data: updated, error } = await admin
    .from("platform_campaigns")
    .update({
      status: nextStatus,
      ...(nextStatus === "active" && !existing.published_at ? { published_at: new Date().toISOString() } : {}),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: "Could not update campaign." }, { status: 500 });
  }

  // Enqueue idempotent transactional outbox notifications when publishing a campaign
  let enqueued = 0;
  if (nextStatus === "active" && body.enqueueNotifications !== false) {
    const [{ data: profiles }, { data: subs }] = await Promise.all([
      admin.from("profiles").select("id").limit(500),
      admin.from("subscriptions").select("user_id, status"),
    ]);
    const paidUsers = new Set((subs ?? []).filter(s => s.status === "active" || s.status === "trialing").map(s => s.user_id));
    const recipients = (profiles ?? [])
      .map(p => p.id)
      .filter(uid => {
        if (updated.target_audience === "all_free" || updated.target_audience === "starter_only") {
          return !paidUsers.has(uid);
        }
        if (updated.target_audience === "specific_users") {
          return Array.isArray(updated.target_user_ids) && updated.target_user_ids.includes(uid);
        }
        return true;
      });

    if (recipients.length > 0) {
      const outboxRows = recipients.map(recipientId => ({
        campaign_id: updated.id,
        recipient_user_id: recipientId,
        notification_type: updated.campaign_type === "maintenance" ? "maintenance" : "promotional",
        title: updated.headline.slice(0, 160),
        body: (updated.body || updated.description || "View your new offer inside DRIX Studio.").slice(0, 500),
        href: updated.cta_href || "/billing",
        idempotency_key: buildNotificationIdempotencyKey(updated.id, recipientId, "campaign_offer"),
        scheduled_for: updated.starts_at || new Date().toISOString(),
        status: "pending",
      }));
      const { error: outboxErr } = await admin
        .from("notification_outbox")
        .upsert(outboxRows, { onConflict: "idempotency_key", ignoreDuplicates: true });
      if (!outboxErr) enqueued = outboxRows.length;
    }
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: `campaign.${nextStatus}`,
    targetResource: `campaign:${id}`,
    outcome: "succeeded",
    beforeState: { status: existing.status },
    afterState: { status: nextStatus, enqueued },
  });

  return NextResponse.json({ campaign: updated, enqueued });
}
