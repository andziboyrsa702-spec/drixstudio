import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in with the invited email address first." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid invitation request." }, { status: 400 }); }
  const token = typeof body.token === "string" ? body.token : "";
  if (token.length < 32 || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) return NextResponse.json({ error: "Invitation token is invalid." }, { status: 400 });
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data, error } = await supabase.rpc("accept_project_invitation", { p_token_hash: tokenHash });
  if (error || typeof data !== "string") return NextResponse.json({ error: error?.message ?? "Invitation could not be accepted." }, { status: 400 });
  return NextResponse.json({ accepted: true, projectId: data });
}
