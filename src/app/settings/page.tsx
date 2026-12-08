import { CheckCircle2, Database, Save, Server, Shield } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { updateProfile } from "@/app/auth/actions";

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const { user, displayName } = await requireStudioUser();
  const params = await searchParams;

  const supabaseHost = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/^https?:\/\//, "");

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Studio Settings"
      sectionSubtitle="Operator profile, production environment health and security posture"
    >
      <div className="mx-auto max-w-[1060px] space-y-5">
        {params.saved === "1" && (
          <div className="rounded-md border border-[#2a5946] bg-[#11241c] px-4 py-2.5 text-[12px] text-[#8be0be]">
            Operator profile updated in Supabase.
          </div>
        )}
        {params.error && (
          <div className="rounded-md border border-[#6e2f2f] bg-[#241315] px-4 py-2.5 text-[12px] text-[#f3a8a8]">
            {params.error}
          </div>
        )}

        {/* Operator Profile */}
        <section className="rounded-xl border border-[#222222] bg-[#121212] p-5">
          <h2 className="text-[14px] font-semibold text-[#f2f2f2]">Operator Identity</h2>
          <p className="mt-0.5 text-[11.5px] text-[#7a7a7a]">
            Persisted to your authenticated Supabase profile record
          </p>

          <form action={updateProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[11.5px] font-medium text-[#b5b5b5]">Display Name</span>
              <input
                name="display_name"
                defaultValue={displayName}
                maxLength={80}
                className="h-9 w-full rounded-md border border-[#2c2c2c] bg-[#0b0b0b] px-3 text-[13px] text-[#f2f2f2] focus:border-[#f2f2f2] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11.5px] font-medium text-[#b5b5b5]">Account Email</span>
              <input
                value={user.email ?? ""}
                disabled
                className="h-9 w-full rounded-md border border-[#222222] bg-[#0e0e0e] px-3 font-mono text-[12px] text-[#7a7a7a]"
              />
            </label>

            <div className="sm:col-span-2 flex justify-end border-t border-[#222222] pt-4">
              <button
                type="submit"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-4 text-[12px] font-semibold text-[#0a0a0a] hover:bg-[#ffffff] cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" /> Save Profile
              </button>
            </div>
          </form>
        </section>

        {/* System Diagnostics */}
        <section className="rounded-xl border border-[#222222] bg-[#121212] p-5 space-y-3">
          <h2 className="text-[14px] font-semibold text-[#f2f2f2]">
            Infrastructure & Security Diagnostics
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-md border border-[#222222] bg-[#161616] p-3.5">
              <div className="flex items-center justify-between">
                <Database className="h-4 w-4 text-[#a1a1a1]" />
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#e6e6e6]">
                  <CheckCircle2 className="h-3 w-3" /> CONNECTED
                </span>
              </div>
              <div className="mt-2.5 text-[12.5px] font-medium text-[#f2f2f2]">
                Supabase PostgreSQL
              </div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-[#707070]">
                {supabaseHost || "Configured via env"}
              </div>
            </div>

            <div className="rounded-md border border-[#222222] bg-[#161616] p-3.5">
              <div className="flex items-center justify-between">
                <Shield className="h-4 w-4 text-[#f2f2f2]" />
                <span className="font-mono text-[10px] text-[#ffffff]">PRIVATE</span>
              </div>
              <div className="mt-2.5 text-[12.5px] font-medium text-[#f2f2f2]">
                Storage & RLS Isolation
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#707070]">
                project-media · project-exports
              </div>
            </div>

            <div className="rounded-md border border-[#222222] bg-[#161616] p-3.5">
              <div className="flex items-center justify-between">
                <Server className="h-4 w-4 text-[#a1a1a1]" />
                <span className="font-mono text-[10px] text-[#9a9a9a]">ASYNC QUEUE</span>
              </div>
              <div className="mt-2.5 text-[12.5px] font-medium text-[#f2f2f2]">
                FFmpeg Render Worker
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#707070]">
                Atomic RPC claim · H.264 / AAC
              </div>
            </div>
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
