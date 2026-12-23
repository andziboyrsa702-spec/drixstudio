import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  checkShareRateLimit,
  evaluateShareAccess,
  hashShareToken,
  verifySharePassword,
  type ShareAccessType,
  type SharePermission,
} from "@/lib/project-sharing-engine";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "Invalid share link." }, { status: 400 });
  }

  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!checkShareRateLimit(`share:${clientIp}:${token.slice(0, 8)}`, 40, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "comment";
  const reviewerName = typeof body.reviewerName === "string" && body.reviewerName.trim() ? body.reviewerName.trim().slice(0, 120) : "External Reviewer";
  const reviewerEmail = typeof body.reviewerEmail === "string" ? body.reviewerEmail.trim().toLowerCase().slice(0, 320) : "";
  const password = typeof body.password === "string" ? body.password : "";

  const admin = createAdminClient();
  const { data: link } = await admin
    .from("project_share_links")
    .select("id, project_id, access_type, permission, allowed_emails, password_salt, password_hash, allow_downloads, allow_comments, expires_at, revoked_at, access_count")
    .eq("token_hash", hashShareToken(token))
    .maybeSingle();

  if (!link) return NextResponse.json({ error: "Share link not found." }, { status: 404 });

  const hasPassword = Boolean(link.password_hash);
  const passwordVerified = !hasPassword || verifySharePassword(password, link.password_salt, link.password_hash);

  const access = evaluateShareAccess(
    {
      revokedAt: link.revoked_at,
      expiresAt: link.expires_at,
      accessType: link.access_type as ShareAccessType,
      permission: link.permission as SharePermission,
      allowedEmails: link.allowed_emails ?? [],
      hasPassword,
      allowDownloads: link.allow_downloads,
      allowComments: link.allow_comments,
    },
    { email: reviewerEmail, passwordVerified }
  );

  if (!access.allowed) {
    if (access.reason === "password_required") {
      await admin.from("project_share_events").insert({ share_link_id: link.id, project_id: link.project_id, event_type: "password_failed", actor_email: reviewerEmail });
    }
    const status = access.reason === "password_required" || access.reason === "email_restricted" ? 403 : 410;
    return NextResponse.json({ error: access.reason, reason: access.reason }, { status });
  }

  // Unlock & fetch preview payloads cleanly without exposing raw bucket paths
  if (action === "unlock") {
    const [{ data: project }, { data: assets }, { data: comments }, { data: versions }] = await Promise.all([
      admin.from("projects").select("id, name, status, updated_at").eq("id", link.project_id).maybeSingle(),
      admin.from("media_assets").select("id, original_filename, media_type, bucket_id, object_path, size_bytes").eq("project_id", link.project_id).order("created_at", { ascending: false }).limit(12),
      admin.from("project_share_comments").select("id, reviewer_name, time_seconds, body, decision, project_version, created_at").eq("project_id", link.project_id).order("created_at", { ascending: false }).limit(40),
      admin.from("project_versions").select("version_number, label, summary, created_at").eq("project_id", link.project_id).order("version_number", { ascending: false }).limit(10),
    ]);

    const paths = (assets ?? []).map(a => a.object_path);
    const signedMap = new Map<string, string>();
    if (paths.length > 0) {
      const { data: batch } = await admin.storage.from("project-media").createSignedUrls(paths, 900);
      for (const entry of batch ?? []) {
        if (entry.path && entry.signedUrl) signedMap.set(entry.path, entry.signedUrl);
      }
    }

    await admin.from("project_share_links").update({ access_count: (link.access_count ?? 0) + 1, last_accessed_at: new Date().toISOString() }).eq("id", link.id);
    await admin.from("project_share_events").insert({ share_link_id: link.id, project_id: link.project_id, event_type: "viewed", actor_name: reviewerName, actor_email: reviewerEmail });

    return NextResponse.json(
      {
        project,
        permissions: {
          permission: access.effectivePermission,
          canDownload: access.canDownload,
          canComment: access.canComment,
          canApprove: access.canApprove,
        },
        assets: (assets ?? []).map(a => ({
          id: a.id,
          name: a.original_filename,
          mediaType: a.media_type,
          sizeBytes: a.size_bytes,
          previewUrl: signedMap.get(a.object_path) ?? null,
        })),
        comments: comments ?? [],
        versions: versions ?? [],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // Comment / Approve / Request Changes / Reject
  const decision = ["note", "approved", "changes_requested", "rejected"].includes(String(body.decision))
    ? String(body.decision)
    : "note";
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 2000) : "";
  const timeSeconds = Math.max(0, Number(body.timeSeconds) || 0);
  const projectVersion = Math.max(1, Math.floor(Number(body.projectVersion) || 1));

  if (decision === "note" && !access.canComment) {
    return NextResponse.json({ error: "Comments are disabled on this link." }, { status: 403 });
  }
  if (decision !== "note" && !access.canApprove) {
    return NextResponse.json({ error: "Approvals are not enabled on this link." }, { status: 403 });
  }
  if (!text) return NextResponse.json({ error: "Enter feedback before submitting." }, { status: 400 });

  const { data: saved, error: saveErr } = await admin
    .from("project_share_comments")
    .insert({
      project_id: link.project_id,
      share_link_id: link.id,
      reviewer_name: reviewerName,
      reviewer_email: reviewerEmail,
      time_seconds: timeSeconds,
      body: text,
      decision,
      project_version: projectVersion,
    })
    .select("id, reviewer_name, time_seconds, body, decision, project_version, created_at")
    .single();

  if (saveErr) return NextResponse.json({ error: "Could not save review feedback." }, { status: 500 });

  await admin.from("project_share_events").insert({
    share_link_id: link.id,
    project_id: link.project_id,
    event_type: decision === "note" ? "commented" : decision,
    actor_name: reviewerName,
    actor_email: reviewerEmail,
    metadata: { projectVersion, timeSeconds },
  });

  return NextResponse.json({ comment: saved }, { status: 201 });
}
