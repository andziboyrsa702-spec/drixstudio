"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_PROJECT_SPECS,
  encodeProjectDescription,
  type AspectRatio,
  type FrameRate,
  type ProjectType,
  type Resolution
} from "@/lib/types";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://drix-studio-web-production.up.railway.app"
).replace(/\/$/, "");

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    redirect("/login?error=Enter%20your%20email%20and%20password");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect("/login?error=" + encodeURIComponent(error.message));
  }
  redirect("/");
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!email || password.length < 8) {
    redirect(
      "/login?error=Use%20a%20valid%20email%20and%20a%20password%20of%20at%20least%208%20characters"
    );
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${siteUrl}/auth/callback`
    }
  });
  if (error) {
    redirect("/login?error=" + encodeURIComponent(error.message));
  }
  if (data.session) {
    redirect("/");
  }
  redirect("/login?message=Check%20your%20email%20to%20confirm%20your%20account");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const summary = String(formData.get("description") ?? "").trim();
  const type = (String(formData.get("project_type") ?? "video") || "video") as ProjectType;
  const resolution = (String(formData.get("resolution") ?? "1080p") || "1080p") as Resolution;
  const fpsRaw = Number(formData.get("fps") ?? 30);
  const fps = ([24, 25, 30, 50, 60].includes(fpsRaw) ? fpsRaw : 30) as FrameRate;
  const aspectRatio = (String(formData.get("aspect_ratio") ?? "16:9") || "16:9") as AspectRatio;
  const launchTarget = String(formData.get("launch") ?? "projects");

  if (!name || name.length > 120) {
    redirect("/projects?error=Project%20name%20must%20be%201-120%20characters");
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const encodedDescription = encodeProjectDescription(summary, {
    type: type || DEFAULT_PROJECT_SPECS.type,
    resolution: resolution || DEFAULT_PROJECT_SPECS.resolution,
    fps,
    aspectRatio: aspectRatio || DEFAULT_PROJECT_SPECS.aspectRatio
  });

  const projectId = crypto.randomUUID();
  const { error } = await supabase.from("projects").insert({
    id: projectId,
    name,
    description: encodedDescription,
    owner_id: user.id,
    status: "active"
  });

  if (error) {
    redirect("/projects?error=" + encodeURIComponent(error.message || "Could not create project."));
  }

  revalidatePath("/");
  revalidatePath("/projects");

  if (launchTarget === "editor") redirect(`/editor/${projectId}`);
  if (launchTarget === "podcast") redirect(`/podcast?project=${projectId}`);
  if (launchTarget === "audio") redirect(`/audio?project=${projectId}`);
  if (launchTarget === "shorts") redirect(`/shorts?project=${projectId}`);
  redirect("/projects?created=1");
}

export async function updateProjectStatus(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const status = String(formData.get("status") ?? "active");
  if (!projectId || !["draft", "active", "archived"].includes(status)) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase
    .from("projects")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", projectId);

  revalidatePath("/");
  revalidatePath("/projects");
}

export async function deleteProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  if (!projectId) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("projects").delete().eq("id", projectId);
  revalidatePath("/");
  revalidatePath("/projects");
}

export async function updateProfile(formData: FormData) {
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 80);
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, display_name: displayName || null, updated_at: new Date().toISOString() });

  revalidatePath("/settings");
  revalidatePath("/");
  if (error) {
    redirect("/settings?error=" + encodeURIComponent(error.message));
  }
  redirect("/settings?saved=1");
}
