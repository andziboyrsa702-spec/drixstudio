import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { requirePlatformAdmin } from "@/lib/server/platform-admin-auth";
import { AdminConsoleClient } from "./admin-console-client";

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) {
    const payload = await auth.response.json().catch(() => ({})) as { reason?: string; migrationPending?: boolean };
    if (payload.reason === "mfa_required") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#070708] p-6 text-[#f4f4f4]">
          <div className="max-w-md space-y-4 rounded-lg border border-[#3d2528] bg-[#0e0e0f] p-7 text-center">
            <ShieldAlert className="mx-auto h-7 w-7 text-[#ed1c2b]" />
            <h1 className="text-lg font-semibold">Administrator MFA Required</h1>
            <p className="text-[12.5px] text-[#9a9a9a]">Platform administration requires verified multi-factor authentication (AAL2).</p>
            <Link href="/auth/mfa" className="inline-flex h-9 items-center rounded-md bg-[#c91522] px-4 text-[12.5px] font-medium text-white">
              Verify Authenticator
            </Link>
          </div>
        </div>
      );
    }
    if (payload.migrationPending) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#070708] p-6 text-[#f4f4f4]">
          <div className="max-w-lg space-y-3 rounded-lg border border-[#3d3420] bg-[#14110a] p-7">
            <h1 className="text-lg font-semibold">Platform Admin Migration Pending</h1>
            <p className="text-[12.5px] text-[#d6be85]">
              Apply <code>supabase/migrations/20261223000600_platform_admin_campaigns_security.sql</code> and provision your user row in <code>public.platform_admins</code> with MFA enabled to unlock <code>/admin</code>.
            </p>
          </div>
        </div>
      );
    }
    // Deny-by-default: normal users and workspace owners receive 404
    notFound();
  }

  return <AdminConsoleClient adminEmail={auth.ctx.email} adminRole={auth.ctx.role} />;
}
