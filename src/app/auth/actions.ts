"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEntitlements } from "@/lib/entitlements";
import { canCreateProject, canUseResolution, resolvePlanTier } from "@/lib/entitlement-access";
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

async function resolveOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin.replace(/\/$/, "");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : siteUrl;
}

export async function signInWithProvider(formData: FormData) {
  const provider = String(formData.get("provider") ?? "");
  if (provider !== "google" && provider !== "azure") {
    redirect("/login?error=Unsupported%20sign-in%20provider");
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/auth/callback?next=/`,
      // Microsoft (Azure AD) requires the email scope to return the user's address
      ...(provider === "azure" ? { scopes: "email openid profile offline_access" } : {}),
      ...(provider === "google" ? { queryParams: { prompt: "select_account" } } : {})
    }
  });

  if (error || !data?.url) {
    const label = provider === "google" ? "Google" : "Microsoft";
    redirect(
      "/login?error=" +
        encodeURIComponent(
          error?.message?.includes("not enabled")
            ? `${label} sign-in is not enabled for this workspace yet.`
            : error?.message || `Could not start ${label} sign-in.`
        )
    );
  }

  redirect(data.url);
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    redirect("/login?error=Enter%20your%20email%20address%20to%20recover%20your%20password");
  }
  const origin = await resolveOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/auth/reset-password`
  });
  if (error) {
    redirect("/login?error=" + encodeURIComponent(error.message));
  }
  redirect(
    "/login?message=" +
      encodeURIComponent("Password recovery link sent. Check your inbox to set a new password.")
  );
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");
  if (password.length < 8) {
    redirect("/auth/reset-password?error=Password%20must%20be%20at%20least%208%20characters");
  }
  if (password !== confirm) {
    redirect("/auth/reset-password?error=Passwords%20do%20not%20match");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect("/auth/reset-password?error=" + encodeURIComponent(error.message));
  }
  redirect("/?password_updated=1");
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
  const resolutionRaw = String(formData.get("resolution") ?? "1080p");
  const resolution = (["720p", "1080p", "1440p", "4k"].includes(resolutionRaw) ? resolutionRaw : DEFAULT_PROJECT_SPECS.resolution) as Resolution;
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

  // Server-side idempotency guard: prevent accidental double-click / double-submit duplicate projects
  const tenSecondsAgo = new Date(Date.now() - 10_000).toISOString();
  const { data: recentDuplicate } = await supabase
    .from("projects")
    .select("id")
    .eq("owner_id", user.id)
    .eq("name", name)
    .gte("created_at", tenSecondsAgo)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const projectId = recentDuplicate?.id ?? crypto.randomUUID();
  if (!recentDuplicate) {
    const [{ data: subscription, error: subscriptionError }, { count: projectCount, error: countError }] = await Promise.all([
      supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", user.id)
    ]);
    if (subscriptionError || countError) {
      redirect("/projects?error=Could%20not%20verify%20your%20project%20entitlements");
    }
    const entitlements = getEntitlements(resolvePlanTier(subscription));
    if (!canCreateProject(entitlements, projectCount ?? 0)) {
      redirect("/projects?error=Your%20current%20plan%20has%20reached%20its%20project%20limit");
    }
    if (!canUseResolution(entitlements, resolution)) {
      redirect("/projects?error=Your%20current%20plan%20does%20not%20include%20that%20export%20resolution");
    }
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

export async function duplicateProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  if (!projectId) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: source } = await supabase
    .from("projects")
    .select("name, description, status")
    .eq("id", projectId)
    .maybeSingle();

  if (!source) return;

  const [{ data: subscription, error: subscriptionError }, { count: projectCount, error: countError }] = await Promise.all([
    supabase.from("subscriptions").select("plan_tier, status").eq("user_id", user.id).maybeSingle(),
    supabase.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", user.id)
  ]);
  if (subscriptionError || countError) redirect("/projects?error=Could%20not%20verify%20your%20project%20entitlements");
  const entitlements = getEntitlements(resolvePlanTier(subscription));
  if (!canCreateProject(entitlements, projectCount ?? 0)) redirect("/projects?error=Your%20current%20plan%20has%20reached%20its%20project%20limit");

  const newId = crypto.randomUUID();
  const copyName = `${source.name} (Copy)`.slice(0, 120);
  const { error } = await supabase.from("projects").insert({
    id: newId,
    name: copyName,
    description: source.description,
    owner_id: user.id,
    status: source.status || "active"
  });

  if (!error) {
    const { data: sessionRow } = await supabase
      .from("edit_sessions")
      .select("timeline")
      .eq("project_id", projectId)
      .maybeSingle();
    if (sessionRow?.timeline) {
      await supabase.from("edit_sessions").upsert(
        { project_id: newId, timeline: sessionRow.timeline, updated_by: user.id },
        { onConflict: "project_id" }
      );
    }
  }

  revalidatePath("/");
  revalidatePath("/projects");
}

export async function updateProfile(formData: FormData) {
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 80);
  const studioName = String(formData.get("studio_name") ?? "").trim().slice(0, 80);
  const roleTitle = String(formData.get("role_title") ?? "").trim().slice(0, 80);
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280);
  const website = String(formData.get("website") ?? "").trim().slice(0, 160);
  const timezone = String(formData.get("timezone") ?? "").trim().slice(0, 60);
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim().slice(0, 500);

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ error: profileErr }, { error: authErr }] = await Promise.all([
    supabase
      .from("profiles")
      .upsert({ id: user.id, display_name: displayName || null, avatar_url: avatarUrl || null, updated_at: new Date().toISOString() }),
    supabase.auth.updateUser({
      data: {
        full_name: displayName || undefined,
        studio_name: studioName || undefined,
        role_title: roleTitle || undefined,
        bio: bio || undefined,
        website: website || undefined,
        timezone: timezone || undefined,
        avatar_url: avatarUrl || undefined
      }
    })
  ]);

  revalidatePath("/settings");
  revalidatePath("/");
  const errMsg = profileErr?.message || authErr?.message;
  if (errMsg) {
    redirect("/settings?error=" + encodeURIComponent(errMsg));
  }
  redirect("/settings?saved=1");
}

export async function changeAccountPassword(formData: FormData) {
  const nextPassword = String(formData.get("new_password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");
  if (nextPassword.length < 8) {
    redirect("/settings?error=New%20password%20must%20be%20at%20least%208%20characters");
  }
  if (nextPassword !== confirm) {
    redirect("/settings?error=Passwords%20do%20not%20match");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: nextPassword });
  if (error) {
    redirect("/settings?error=" + encodeURIComponent(error.message));
  }
  redirect("/settings?saved=password");
}

export async function signOutAllSessions() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login?message=" + encodeURIComponent("Signed out of all devices."));
}
