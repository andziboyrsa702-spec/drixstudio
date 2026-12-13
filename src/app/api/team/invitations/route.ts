import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getEntitlements } from "@/lib/entitlements";
import { resolvePlanTier } from "@/lib/entitlement-access";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid project ID required." }, { status: 400 });
  const { data, error } = await supabase.from("project_invitations").select("id, project_id, invited_email, role, invited_by, expires_at, accepted_at, revoked_at, created_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: "Could not load invitations. Only project owners can manage them." }, { status: 403 });
  return NextResponse.json({ invitations: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = body.role === "viewer" ? "viewer" : body.role === "editor" ? "editor" : "";
  if (!UUID.test(projectId) || !EMAIL.test(email) || email.length > 320 || !role) return NextResponse.json({ error: "Enter a valid email, project and editor/viewer role." }, { status: 400 });
  const { data: project } = await supabase.from("projects").select("id, name, owner_id").eq("id", projectId).maybeSingle();
  if (!project || project.owner_id !== user.id) return NextResponse.json({ error: "Only the project owner can invite collaborators." }, { status: 403 });

  const { data: ownedProjects, error: ownedProjectsError } = await supabase
    .from("projects").select("id").eq("owner_id", user.id);
  if (ownedProjectsError) return NextResponse.json({ error: "Could not verify workspace ownership." }, { status: 500 });
  const ownedProjectIds = (ownedProjects ?? []).map(item => item.id);
  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle();
  if (subscriptionError) return NextResponse.json({ error: "Could not verify the workspace team-seat allowance." }, { status: 500 });
  let members: Array<{ user_id: string }> = [];
  let pending: Array<{ id: string; invited_email: string }> = [];
  if (ownedProjectIds.length) {
    const [membersResult, pendingResult] = await Promise.all([
      supabase.from("project_members").select("user_id").in("project_id", ownedProjectIds),
      supabase.from("project_invitations").select("id, invited_email").in("project_id", ownedProjectIds).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString())
    ]);
    if (membersResult.error || pendingResult.error) {
      return NextResponse.json({ error: "Could not verify the workspace team-seat allowance." }, { status: 500 });
    }
    members = membersResult.data ?? [];
    pending = pendingResult.data ?? [];
  }
  if ((pending ?? []).some(invitation => invitation.invited_email.toLowerCase() === email)) {
    return NextResponse.json({ error: "A pending invitation already exists for this email address." }, { status: 409 });
  }
  const entitlements = getEntitlements(resolvePlanTier(subscription));
  const currentSeats = new Set([user.id, ...(members ?? []).map(member => member.user_id)]).size;
  const pendingSeats = new Set((pending ?? []).map(invitation => invitation.invited_email.toLowerCase())).size;
  if (currentSeats + pendingSeats >= entitlements.limits.teamSeats) {
    return NextResponse.json({ error: `This project has reached its ${entitlements.limits.teamSeats}-seat plan limit. Upgrade the owner account to invite more collaborators.` }, { status: 409 });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase.from("project_invitations").insert({
    project_id: projectId, invited_email: email, role, token_hash: tokenHash, invited_by: user.id, expires_at: expiresAt
  }).select("id, invited_email, role, expires_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not create invitation. Check project ownership and migration status." }, { status: 400 });
  const origin = new URL(request.url).origin;
  return NextResponse.json({
    invitation: data,
    inviteUrl: `${origin}/team/accept?token=${token}`,
    delivery: "link_ready",
    message: "Invitation link created. Copy and send it to the invited email address; email delivery is not configured in this deployment."
  }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid invitation ID required." }, { status: 400 });
  const { data, error } = await supabase.from("project_invitations").update({ revoked_at: new Date().toISOString() }).eq("id", id).is("accepted_at", null).is("revoked_at", null).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Could not revoke invitation. Only the project owner can revoke pending invitations." }, { status: 403 });
  return NextResponse.json({ revoked: true });
}
