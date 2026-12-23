import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUserEditProject } from "@/lib/server-project-access";
import {
  generateShareToken,
  hashSharePassword,
  hashShareToken,
  normalizeAllowedEmails,
  type ShareAccessType,
  type SharePermission,
} from "@/lib/project-sharing-engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ACCESS_TYPES: ShareAccessType[] = ["restricted", "workspace", "anyone_with_link", "client_review", "public_preview"];
const PERMISSIONS: SharePermission[] = ["view", "comment", "review", "edit"];

function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || Boolean(error.message?.includes("project_share_links"));
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });

  const [{ data: links, error }, { data: events }, { data: comments }] = await Promise.all([
    supabase
      .from("project_share_links")
      .select("id, project_id, label, access_type, permission, allowed_emails, password_hash, allow_downloads, allow_comments, expires_at, revoked_at, last_accessed_at, access_count, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_share_events")
      .select("id, share_link_id, event_type, actor_name, actor_email, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("project_share_comments")
      .select("id, share_link_id, reviewer_name, reviewer_email, time_seconds, body, decision, project_version, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ links: [], events: [], comments: [], migrationPending: true }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Could not load share links." }, { status: 500 });
  }

  return NextResponse.json(
    {
      links: (links ?? []).map(l => ({
        id: l.id,
        label: l.label,
        accessType: l.access_type,
        permission: l.permission,
        allowedEmails: l.allowed_emails ?? [],
        hasPassword: Boolean(l.password_hash),
        allowDownloads: l.allow_downloads,
        allowComments: l.allow_comments,
        expiresAt: l.expires_at,
        revokedAt: l.revoked_at,
        lastAccessedAt: l.last_accessed_at,
        accessCount: l.access_count,
        createdAt: l.created_at,
      })),
      events: events ?? [],
      comments: comments ?? [],
      migrationPending: false,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });
  if (!(await canUserEditProject(supabase, user.id, projectId))) {
    return NextResponse.json({ error: "Editor or owner access is required to share this project." }, { status: 403 });
  }

  const label = typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 120) : "Client Review Link";
  const accessType: ShareAccessType = ACCESS_TYPES.includes(body.accessType as ShareAccessType) ? (body.accessType as ShareAccessType) : "client_review";
  const permission: SharePermission = accessType === "public_preview"
    ? "view"
    : PERMISSIONS.includes(body.permission as SharePermission) ? (body.permission as SharePermission) : "view";
  const allowedEmails = normalizeAllowedEmails(body.allowedEmails);
  const allowDownloads = body.allowDownloads === true;
  const allowComments = body.allowComments !== false;
  const expiresDays = typeof body.expiresDays === "number" && body.expiresDays > 0 ? Math.min(365, Math.floor(body.expiresDays)) : 14;
  const expiresAt = body.neverExpires === true ? null : new Date(Date.now() + expiresDays * 86_400_000).toISOString();

  const rawPassword = typeof body.password === "string" ? body.password.trim() : "";
  if (rawPassword.length > 0 || body.neverExpires === true || (typeof body.expiresDays === "number" && body.expiresDays > 14)) {
    const shareGate = await requireUserCapability(
      supabase,
      user.id,
      "passwordShareLinks",
      "Password-Protected & Custom Expiring Share Links"
    );
    if (!shareGate.ok) return shareGate.response;
  }
  const pw = rawPassword.length >= 4 ? hashSharePassword(rawPassword) : null;

  const token = generateShareToken();
  const tokenHash = hashShareToken(token);

  const { data, error } = await supabase
    .from("project_share_links")
    .insert({
      project_id: projectId,
      created_by: user.id,
      label,
      token_hash: tokenHash,
      access_type: accessType,
      permission,
      allowed_emails: allowedEmails,
      password_salt: pw?.salt ?? null,
      password_hash: pw?.hash ?? null,
      allow_downloads: allowDownloads,
      allow_comments: allowComments,
      expires_at: expiresAt,
    })
    .select("id, label, access_type, permission, allowed_emails, allow_downloads, allow_comments, expires_at, created_at")
    .single();

  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "This feature is temporarily unavailable. Please try again later." }, { status: 503 });
    return NextResponse.json({ error: "Could not create share link." }, { status: 500 });
  }

  try {
    const admin = createAdminClient();
    await admin.from("project_share_events").insert({
      share_link_id: data.id,
      project_id: projectId,
      event_type: "created",
      actor_email: user.email ?? "",
      metadata: { accessType, permission, hasPassword: Boolean(pw) },
    });
  } catch {
    // Non-blocking audit log write when service role isn't configured locally
  }

  const origin = new URL(request.url).origin;
  return NextResponse.json(
    {
      link: {
        id: data.id,
        label: data.label,
        accessType: data.access_type,
        permission: data.permission,
        allowedEmails: data.allowed_emails ?? [],
        hasPassword: Boolean(pw),
        allowDownloads: data.allow_downloads,
        allowComments: data.allow_comments,
        expiresAt: data.expires_at,
        revokedAt: null,
        accessCount: 0,
        createdAt: data.created_at,
      },
      // Raw token returned ONLY ONCE on creation
      shareUrl: `${origin}/share/${token}`,
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Valid link ID required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.allowDownloads === "boolean") patch.allow_downloads = body.allowDownloads;
  if (typeof body.allowComments === "boolean") patch.allow_comments = body.allowComments;
  if (PERMISSIONS.includes(body.permission as SharePermission)) patch.permission = body.permission;
  if (body.revoke === true) patch.revoked_at = new Date().toISOString();

  let newShareUrl: string | null = null;
  if (body.regenerate === true) {
    const token = generateShareToken();
    patch.token_hash = hashShareToken(token);
    patch.revoked_at = null;
    newShareUrl = `${new URL(request.url).origin}/share/${token}`;
  }

  const { data, error } = await supabase
    .from("project_share_links")
    .update(patch)
    .eq("id", id)
    .select("id, project_id, permission, allow_downloads, allow_comments, revoked_at")
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Could not update share link." }, { status: 403 });

  if (body.revoke === true || body.regenerate === true) {
    try {
      const admin = createAdminClient();
      await admin.from("project_share_events").insert({
        share_link_id: data.id,
        project_id: data.project_id,
        event_type: body.revoke === true ? "revoked" : "regenerated",
        actor_email: user.email ?? "",
      });
    } catch {
      // ignore
    }
  }

  return NextResponse.json({ updated: true, link: data, ...(newShareUrl ? { shareUrl: newShareUrl } : {}) });
}
