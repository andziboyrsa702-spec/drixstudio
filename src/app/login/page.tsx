import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AuthForm from "./auth-form";

type Props = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/projects");
  const params = await searchParams;
  return (
    <main className="auth-page">
      <div className="auth-top"><Link className="brand" href="/"><span className="brand-mark">D</span><span>DRIX<span className="brand-light">STUDIO</span></span></Link><span className="auth-top-note">PRODUCTION WORKSPACE</span></div>
      <section className="auth-card">
        <div className="eyebrow">YOUR WORKSPACE STARTS HERE</div>
        <h1>Good work begins<br/><em>with a clear space.</em></h1>
        <p className="auth-intro">Sign in or create your DRIX STUDIO account to manage your productions.</p>
        <AuthForm error={params.error} message={params.message}/>
        <p className="auth-footnote">Your account is secured by Supabase authentication.</p>
      </section>
      <footer className="auth-footer">DRIX STUDIO <span>·</span> Built for serious production.</footer>
    </main>
  );
}