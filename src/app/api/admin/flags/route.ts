import { NextResponse } from "next/server";
import { requirePlatformAdmin, recordAdminAudit } from "@/lib/server/platform-admin-auth";

export async function PUT(request: Request) {
  const auth = await requirePlatformAdmin("feature_flags.manage");
  if (!auth.ok) return auth.response;
  const { admin, userId, role } = auth.ctx;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key.trim().toLowerCase() : "";
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 120) : "";
  if (!/^[a-z0-9_.-]{2,80}$/.test(key) || !label) {
    return NextResponse.json({ error: "Valid flag key (a-z, 0-9, _.-) and label required." }, { status: 400 });
  }

  const rolloutPct = Math.max(0, Math.min(100, Math.round(Number(body.rollout_pct ?? 100))));
  const minPlanTier = ["starter", "creator", "professional", "studio"].includes(String(body.min_plan_tier))
    ? String(body.min_plan_tier)
    : null;

  const { data, error } = await admin
    .from("platform_feature_flags")
    .upsert(
      {
        key,
        label,
        description: typeof body.description === "string" ? body.description.trim().slice(0, 400) : "",
        enabled: body.enabled === true,
        rollout_pct: rolloutPct,
        min_plan_tier: minPlanTier,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    )
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "Could not update feature flag." }, { status: 500 });

  await recordAdminAudit(admin, {
    actorId: userId,
    actorRole: role,
    action: "feature_flag.upsert",
    targetResource: `flag:${key}`,
    outcome: "succeeded",
    afterState: { enabled: data.enabled, rollout_pct: data.rollout_pct },
  });

  return NextResponse.json({ flag: data });
}
