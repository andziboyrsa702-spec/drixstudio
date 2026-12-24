import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashShareToken } from "@/lib/project-sharing-engine";
import { ClientReviewPortal } from "./client-review-portal";

export const dynamic = "force-dynamic";

export default async function SharedProjectPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const admin = createAdminClient();
  const { data: link } = await admin
    .from("project_share_links")
    .select("id, project_id, label, access_type, allowed_emails, password_hash, expires_at, revoked_at")
    .eq("token_hash", hashShareToken(token))
    .maybeSingle();

  if (!link || link.revoked_at) notFound();
  if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) notFound();

  const { data: project } = await admin
    .from("projects")
    .select("name")
    .eq("id", link.project_id)
    .maybeSingle();

  const requiresEmail = link.access_type === "restricted" || (link.allowed_emails?.length ?? 0) > 0;

  return (
    <div className="min-h-screen bg-[rgba(8,8,12,0.68)] px-4 py-10 text-[#f5f5f7]">
      <ClientReviewPortal
        token={token}
        projectName={project?.name || "Shared Project"}
        label={link.label}
        requiresPassword={Boolean(link.password_hash)}
        requiresEmail={requiresEmail}
      />
    </div>
  );
}
