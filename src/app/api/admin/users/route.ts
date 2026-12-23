import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit, recordSecurityEvent } from "@/lib/server/platform-admin-auth";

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
    admin.from("trial_activations").select("user_id, plan_tier, status, expires_at").eq("status", "active"),
  ]);

  const subMap = new Map((subs ?? []).map(s => [s.user_id, s]));
  const ctrlMap = new Map((controls ?? []).map(c => [c.user_id, c]));
  const trialMap = new Map((trials ?? []).map(t => [t.user_id, t]));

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
  const action = body.action === "suspend" ? "suspend" : body.action === "restore" ? "restore" : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";

  if (!UUID.test(targetUserId) || !action) {
    return NextResponse.json({ error: "Valid userId and action (suspend|restore) required." }, { status: 400 });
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
