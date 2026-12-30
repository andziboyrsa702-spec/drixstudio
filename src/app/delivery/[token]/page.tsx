import crypto from "node:crypto";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatBytes } from "@/lib/timecode";
import { DeliveryClientActions } from "@/components/publishing/delivery-client-actions";

export const dynamic = "force-dynamic";

export default async function PublicDeliveryPortalPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const supabase = createAdminClient();
  const { data: pkg } = await supabase
    .from("delivery_packages")
    .select("id, title, client_name, version, status, notes, expires_at, revoked_at, created_at, delivery_package_items(id, kind, label, version_label, filename, size_bytes)")
    .eq("share_token_hash", tokenHash)
    .maybeSingle();

  if (!pkg || pkg.revoked_at) notFound();
  if (pkg.expires_at && new Date(pkg.expires_at).getTime() < Date.now()) notFound();

  await supabase.from("delivery_events").insert({ package_id: pkg.id, event_type: "viewed" });

  const items = pkg.delivery_package_items ?? [];

  return (
    <div className="drix-public-doc min-h-screen px-4 py-12 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-3xl glass-panel rounded-3xl p-8 sm:p-12">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-secondary)]">
          DRIX Delivery Portal · v{pkg.version}
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{pkg.title}</h1>
        {pkg.client_name && <p className="mt-1 text-sm text-[var(--ink-secondary)]">Prepared for {pkg.client_name}</p>}
        {pkg.notes && <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-secondary)]">{pkg.notes}</p>}

        <div className="mt-8 space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-secondary)]">
            Deliverables ({items.length})
          </div>
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.16] px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{item.label}</div>
                <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                  {item.filename} · {item.version_label} · {formatBytes(item.size_bytes ?? 0)}
                </div>
              </div>
              <a
                href={`/api/delivery/${encodeURIComponent(token)}?itemId=${encodeURIComponent(item.id)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#d11a2a] px-3 text-xs font-medium text-white hover:brightness-110"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
            </div>
          ))}
        </div>

        <DeliveryClientActions token={token} initialStatus={pkg.status} />

        {pkg.expires_at && (
          <p className="mt-6 font-mono text-[10px] text-[var(--ink-secondary)]">
            Secure link expires {new Date(pkg.expires_at).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  );
}
