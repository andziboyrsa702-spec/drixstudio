import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Avatar must be JPG, PNG or WebP and no larger than 5 MB." }, { status: 400 });
  }
  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const path = `${user.id}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from("user-avatars").upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "Avatar upload failed. Confirm the team/settings migration has been applied." }, { status: 400 });
  const { error: profileError } = await supabase.from("profiles").upsert({ id: user.id, avatar_url: path, updated_at: new Date().toISOString() });
  if (profileError) {
    await supabase.storage.from("user-avatars").remove([path]);
    return NextResponse.json({ error: "Avatar uploaded but profile could not be updated." }, { status: 500 });
  }
  const { data: signed } = await supabase.storage.from("user-avatars").createSignedUrl(path, 60 * 60);
  return NextResponse.json({ path, signedUrl: signed?.signedUrl ?? null });
}

export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();
  const path = profile?.avatar_url;
  if (path && path.startsWith(`${user.id}/`)) await supabase.storage.from("user-avatars").remove([path]);
  const { error } = await supabase.from("profiles").upsert({ id: user.id, avatar_url: null, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "Could not remove avatar." }, { status: 500 });
  return NextResponse.json({ removed: true });
}
