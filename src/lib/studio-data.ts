import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const requireStudioUser = cache(async function requireStudioUser() {
  const supabase = await createClient();
  let user = null;
  try {
    const result = await supabase.auth.getUser();
    if (!result.error) {
      user = result.data.user;
    }
  } catch {
    user = null;
  }

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    displayName:
      profile?.display_name ||
      (typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : null) ||
      user.email?.split("@")[0] ||
      "Producer"
  };
});
