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

import { createAdminClient } from "@/lib/supabase/admin";

async function enqueueAndDeliverCampaignNotifications(
  admin: ReturnType<typeof createAdminClient>,
  campaign: {
    id: string;
    campaign_type: string;
    headline: string;
    body?: string | null;
    description?: string | null;
    cta_href?: string | null;
    target_audience: string;
    target_user_ids?: unknown;
    starts_at?: string | null;
  }
): Promise<{ enqueued: number; delivered: number }> {
  const [{ data: profiles }, { data: subs }] = await Promise.all([
    admin.from("profiles").select("id").limit(500),
    admin.from("subscriptions").select("user_id, status"),
  ]);
  const paidUsers = new Set((subs ?? []).filter(s => s.status === "active" || s.status === "trialing").map(s => s.user_id));
  const recipients = (profiles ?? [])
    .map(p => p.id)
    .filter(uid => {
      if (campaign.target_audience === "all_free" || campaign.target_audience === "starter_only") {
        return !paidUsers.has(uid);
      }
      if (campaign.target_audience === "specific_users") {
        return Array.isArray(campaign.target_user_ids) && campaign.target_user_ids.includes(uid);
      }
      return true;
    });

  if (recipients.length === 0) return { enqueued: 0, delivered: 0 };

  const notifType = campaign.campaign_type === "maintenance" ? "maintenance" : "promotional";
  const safeTitle = campaign.headline.slice(0, 160);
  const safeBody = (campaign.body || campaign.description || "View your new update inside DRIX STUDIO.").slice(0, 500);
  const safeHref = campaign.cta_href || "/billing";
  const nowIso = new Date().toISOString();

  const outboxRows = recipients.map(recipientId => ({
    campaign_id: campaign.id,
    recipient_user_id: recipientId,
    notification_type: notifType,
    title: safeTitle,
    body: safeBody,
    href: safeHref,
    idempotency_key: buildNotificationIdempotencyKey(campaign.id, recipientId, "campaign_offer"),
    scheduled_for: campaign.starts_at || nowIso,
    status: "pending",
  }));

  const { error: outboxErr } = await admin
    .from("notification_outbox")
    .upsert(outboxRows, { onConflict: "idempotency_key", ignoreDuplicates: true });

  if (outboxErr) return { enqueued: 0, delivered: 0 };

  let delivered = 0;
  const { data: pending } = await admin
    .from("notification_outbox")
    .select("id, recipient_user_id, title, body, href")
    .eq("campaign_id", campaign.id)
    .eq("status", "pending")
    .limit(500);

  for (const row of pending ?? []) {
    const { error: insErr } = await admin.from("user_notifications").upsert(
      {
        user_id: row.recipient_user_id,
        campaign_id: campaign.id,
        notification_type: notifType,
        event_type: notifType,
        title: row.title,
        body: row.body,
        href: row.href || "/billing",
        idempotency_key: buildNotificationIdempotencyKey(campaign.id, row.recipient_user_id, "campaign_offer"),
      },
      { onConflict: "user_id,idempotency_key", ignoreDuplicates: true }
    );
    if (!insErr) {
      delivered++;
      await admin
        .from("notification_outbox")
        .update({ status: "delivered", delivered_at: nowIso, last_error: null })
        .eq("id", row.id);
    } else {
      await admin
        .from("notification_outbox")
        .update({ status: "failed", last_error: insErr.message.slice(0, 300) })
        .eq("id", row.id);
    }
  }

  return { enqueued: outboxRows.length, delivered };
}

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

  const publishNow = body.publishNow === true;
  const targetStatus: CampaignStatus = publishNow ? "active" : "draft";

  const { data, error } = await admin
    .from("platform_campaigns")
    .insert({
      name,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "",
      campaign_type: campaignType,
      status: targetStatus,
      ...(publishNow ? { published_at: new Date().toISOString() } : {}),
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

  let enqueued = 0;
  let delivered = 0;
  if (publishNow && body.enqueueNotifications !== false) {
    const res = await enqueueAndDeliverCampaignNotifications(admin, data);
    enqueued = res.enqueued;
    delivered = res.delivered;
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: publishNow ? "campaign.publish" : "campaign.create",
    targetResource: `campaign:${data.id}`,
    outcome: "succeeded",
    afterState: { name: data.name, type: data.campaign_type, status: data.status, enqueued, delivered },
  });

  return NextResponse.json({ campaign: data, enqueued, delivered }, { status: 201 });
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

  // Enqueue AND immediately deliver notifications when publishing a campaign
  let enqueued = 0;
  let delivered = 0;
  let endedTrials = 0;
  if (nextStatus === "active" && body.enqueueNotifications !== false) {
    const res = await enqueueAndDeliverCampaignNotifications(admin, updated);
    enqueued = res.enqueued;
    delivered = res.delivered;
  }

  // Immediately end active trials & notify affected users when an admin pauses, ends, or cancels a campaign
  if (nextStatus === "completed" || nextStatus === "cancelled" || nextStatus === "paused") {
    const nowIso = new Date().toISOString();
    const { data: activeTrials } = await admin
      .from("trial_activations")
      .select("id, user_id, plan_tier")
      .eq("campaign_id", id)
      .eq("status", "active");

    if (activeTrials && activeTrials.length > 0 && (nextStatus === "completed" || nextStatus === "cancelled")) {
      const trialIds = activeTrials.map(t => t.id);
      const { error: revokeErr } = await admin
        .from("trial_activations")
        .update({ status: "revoked", cancelled_at: nowIso, revoked_by: userId })
        .in("id", trialIds);

      if (!revokeErr) {
        endedTrials = activeTrials.length;
        for (const t of activeTrials) {
          const tierLabel = String(t.plan_tier).charAt(0).toUpperCase() + String(t.plan_tier).slice(1);
          await admin.from("user_notifications").upsert(
            {
              user_id: t.user_id,
              campaign_id: id,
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
      }
    }
  }

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: `campaign.${nextStatus}`,
    targetResource: `campaign:${id}`,
    outcome: "succeeded",
    beforeState: { status: existing.status },
    afterState: { status: nextStatus, enqueued, delivered, endedTrials },
  });

  return NextResponse.json({ campaign: updated, enqueued, delivered, endedTrials });
}
