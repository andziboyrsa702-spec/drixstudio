import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DrixWordmark } from "@/components/studio-shell";
import { updatePassword } from "@/app/auth/actions";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=Open%20the%20recovery%20link%20from%20your%20email%20first");
  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink-primary)]">
      <header className="flex h-16 items-center justify-between border-b border-[var(--hairline)] bg-[var(--rail)] px-6 sm:px-10">
        <Link href="/">
          <DrixWordmark />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-7 text-center">
            <h1 className="text-[24px] font-medium tracking-[-0.03em] text-white">
              Set a new password
            </h1>
            <p className="mt-1.5 text-[13px] text-[#858585]">
              Signed in as {user.email}. Choose a strong password for your studio account.
            </p>
          </div>
          <div className="rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] p-7">
            <form action={updatePassword} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#b5b5b5]">New password</span>
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  required
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--canvas)] px-3.5 text-[13.5px] text-white focus:border-[#555555] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="block text-[12px] font-medium text-[#b5b5b5]">
                  Confirm password
                </span>
                <input
                  name="confirm_password"
                  type="password"
                  minLength={8}
                  required
                  placeholder="Re-enter password"
                  className="h-10 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--canvas)] px-3.5 text-[13.5px] text-white focus:border-[#555555] focus:outline-none"
                />
              </label>
              {params.error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#4a2020] bg-[#1f1010] px-3.5 py-2.5 text-[12.5px] text-[#f0a5a5]"
                >
                  {params.error}
                </div>
              )}
              <button
                type="submit"
                className="h-10 w-full rounded-lg bg-[#c91522] text-[13px] font-medium text-white hover:bg-[#ed1c2b] cursor-pointer"
              >
                Update password
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
