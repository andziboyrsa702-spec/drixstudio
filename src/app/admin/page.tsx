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
        <div className="flex min-h-screen items-center justify-center bg-[rgba(8,8,12,0.68)] p-6 text-[#f5f5f7]">
          <div className="max-w-md space-y-4 rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-7 text-center">
            <ShieldAlert className="mx-auto h-7 w-7 text-[#ff453a]" />
            <h1 className="text-lg font-semibold">Administrator MFA Required</h1>
            <p className="text-[12.5px] text-[#a1a1aa]">Platform administration requires verified multi-factor authentication (AAL2).</p>
            <Link href="/auth/mfa" className="inline-flex h-9 items-center rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white">
              Verify Authenticator
            </Link>
          </div>
        </div>
      );
    }
    if (payload.migrationPending) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[rgba(8,8,12,0.68)] p-6 text-[#f5f5f7]">
          <div className="max-w-lg space-y-3 rounded-lg border border-[#ffd60a]/40 bg-[rgba(8,8,12,0.68)] p-7">
            <h1 className="text-lg font-semibold">Administration Unavailable</h1>
            <p className="text-[12.5px] text-[#ffd60a]">
              Platform administration is not currently available. Please try again later or contact your system administrator.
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
