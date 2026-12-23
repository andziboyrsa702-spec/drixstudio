import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aggregateMonthlyUsage, getRecentMonthKeys } from "@/lib/billing-intelligence";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const monthKeys = getRecentMonthKeys(6);
  const sixMonthsAgo = `${monthKeys[0]}-01T00:00:00.000Z`;

  const [{ data: projects }, { data: usageRows }, { data: mediaRows }, { data: renderJobs }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id),
    supabase.from("usage_records").select("project_id, metric, quantity, created_at").eq("user_id", user.id).gte("created_at", sixMonthsAgo),
    supabase.from("media_assets").select("project_id, size_bytes"),
    supabase.from("render_jobs").select("project_id, status, output_size_bytes"),
  ]);

  const projectMap = new Map((projects ?? []).map(p => [p.id, p.name]));
  const ownedIds = new Set(projectMap.keys());
  const monthly = aggregateMonthlyUsage(usageRows ?? [], monthKeys);

  const byProject = new Map<string, { projectId: string; projectName: string; storageBytes: number; renderJobs: number; completedRenders: number; renderMinutes: number; shorts: number }>();
  for (const [id, name] of projectMap.entries()) {
    byProject.set(id, { projectId: id, projectName: name, storageBytes: 0, renderJobs: 0, completedRenders: 0, renderMinutes: 0, shorts: 0 });
  }
  for (const m of mediaRows ?? []) {
    if (!ownedIds.has(m.project_id)) continue;
    const entry = byProject.get(m.project_id);
    if (entry) entry.storageBytes += Number(m.size_bytes ?? 0);
  }
  for (const job of renderJobs ?? []) {
    if (!ownedIds.has(job.project_id)) continue;
    const entry = byProject.get(job.project_id);
    if (entry) {
      entry.storageBytes += Number(job.output_size_bytes ?? 0);
      entry.renderJobs += 1;
      if (job.status === "succeeded") entry.completedRenders += 1;
    }
  }
  for (const u of usageRows ?? []) {
    if (!u.project_id || !ownedIds.has(u.project_id)) continue;
    const entry = byProject.get(u.project_id);
    if (!entry) continue;
    if (u.metric === "render_seconds") entry.renderMinutes += Number(u.quantity ?? 0) / 60;
    if (u.metric === "short_generated") entry.shorts += Number(u.quantity ?? 0);
  }

  return NextResponse.json(
    {
      monthly,
      projects: Array.from(byProject.values())
        .map(p => ({ ...p, renderMinutes: Math.ceil(p.renderMinutes) }))
        .sort((a, b) => b.storageBytes - a.storageBytes),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
