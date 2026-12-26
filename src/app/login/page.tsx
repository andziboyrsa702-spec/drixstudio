import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DrixWordmark } from "@/components/drix-wordmark";
import AuthForm from "./auth-form";

type Props = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (user) redirect("/");
  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink-primary)]">
      <header className="flex h-16 items-center justify-between border-b border-[var(--hairline)] bg-[var(--rail)] px-6 sm:px-10">
        <Link href="/" prefetch={false}>
          <DrixWordmark />
        </Link>
        <Link
          href="/"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a1aa] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 text-center">
            <h1 className="text-[26px] font-medium tracking-[-0.03em] text-white">
              Sign in to DRIX Studio
            </h1>
            <p className="mt-2 text-[13.5px] text-[#a1a1aa]">
              Access your projects, media library and active timelines.
            </p>
          </div>

          <div className="rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] p-7">
            <AuthForm error={params.error} message={params.message} />
          </div>

          <p className="mt-6 text-center text-[12px] text-[#71717a]">
            Private production workspace powered by DRIX STUDIO Cloud.
          </p>
        </div>
      </main>
    </div>
  );
}
