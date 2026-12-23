import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/server/platform-admin-auth";
import { computeCampaignFunnel } from "@/lib/platform-admin-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return auth.response;
  const { admin, role, email } = auth.ctx;

  const [
    { count: userCount },
    { data: subs },
    { data: campaigns },
    { data: trials },
    { data: outbox },
    { data: interactions },
    { data: securityEvents },
    { data: auditEvents },
    { data: flags },
    { data: reviews },
  ] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("subscriptions").select("plan_tier, status"),
    admin.from("platform_campaigns").select("*").order("created_at", { ascending: false }).limit(50),
    admin.from("trial_activations").select("campaign_id, status, expires_at"),
    admin.from("notification_outbox").select("campaign_id, status"),
    admin.from("campaign_interactions").select("campaign_id, interaction_type"),
    admin.from("security_events").select("*").order("created_at", { ascending: false }).limit(50),
    admin.from("admin_audit_events").select("*").order("created_at", { ascending: false }).limit(60),
    admin.from("platform_feature_flags").select("*").order("key", { ascending: true }),
    admin.from("project_share_comments").select("id, decision, reviewer_name, project_version, created_at").order("created_at", { ascending: false }).limit(30),
  ]);

  const campaignAnalytics = (campaigns ?? []).map(c => {
    const outRows = (outbox ?? []).filter(o => o.campaign_id === c.id);
    const intRows = (interactions ?? []).filter(i => i.campaign_id === c.id);
    const trRows = (trials ?? []).filter(t => t.campaign_id === c.id);
    return {
      campaignId: c.id,
      name: c.name,
      status: c.status,
      campaignType: c.campaign_type,
      funnel: computeCampaignFunnel({
        eligible: userCount ?? 0,
        sent: outRows.length,
        delivered: outRows.filter(o => o.status === "delivered").length,
        failed: outRows.filter(o => o.status === "failed").length,
        viewed: intRows.filter(i => i.interaction_type === "widget_impression" || i.interaction_type === "notification_open").length,
        activated: trRows.length,
        converted: trRows.filter(t => t.status === "converted").length,
      }),
    };
  });

  const activePaidSubs = (subs ?? []).filter(s => s.status === "active" || s.status === "trialing").length;
  const activeTrials = (trials ?? []).filter(t => t.status === "active" && new Date(t.expires_at).getTime() > Date.now()).length;

  return NextResponse.json(
    {
      admin: { email, role },
      totals: {
        users: userCount ?? 0,
        activePaidSubs,
        activeCampaigns: (campaigns ?? []).filter(c => c.status === "active").length,
        activeTrials,
        pendingNotifications: (outbox ?? []).filter(o => o.status === "pending").length,
        failedNotifications: (outbox ?? []).filter(o => o.status === "failed").length,
      },
      campaigns: campaigns ?? [],
      analytics: campaignAnalytics,
      flags: flags ?? [],
      reviews: reviews ?? [],
      securityEvents: securityEvents ?? [],
      auditEvents: auditEvents ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
