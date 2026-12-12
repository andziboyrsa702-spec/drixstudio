import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const DEFAULTS = {
  defaultResolution: "1080p",
  defaultFps: 30,
  defaultAspect: "16:9",
  defaultSampleRate: 48000,
  autosaveSeconds: 15,
  hardwareAccel: true,
  emailRenderDone: true,
  emailTeamComments: true,
  emailProductUpdates: false
};

function normalize(value: unknown) {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    defaultResolution: ["1080p", "1440p", "4k"].includes(String(raw.defaultResolution)) ? raw.defaultResolution : DEFAULTS.defaultResolution,
    defaultFps: [24, 30, 60].includes(Number(raw.defaultFps)) ? Number(raw.defaultFps) : DEFAULTS.defaultFps,
    defaultAspect: ["16:9", "9:16", "4:5", "1:1"].includes(String(raw.defaultAspect)) ? raw.defaultAspect : DEFAULTS.defaultAspect,
    defaultSampleRate: [44100, 48000, 96000].includes(Number(raw.defaultSampleRate)) ? Number(raw.defaultSampleRate) : DEFAULTS.defaultSampleRate,
    autosaveSeconds: Math.max(5, Math.min(120, Math.round(Number(raw.autosaveSeconds) || DEFAULTS.autosaveSeconds))),
    hardwareAccel: raw.hardwareAccel !== false,
    emailRenderDone: raw.emailRenderDone !== false,
    emailTeamComments: raw.emailTeamComments !== false,
    emailProductUpdates: raw.emailProductUpdates === true
  };
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data, error } = await supabase.from("user_preferences").select("preferences, updated_at").eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load preferences." }, { status: 500 });
  return NextResponse.json({ preferences: normalize(data?.preferences), updatedAt: data?.updated_at ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const preferences = normalize(body.preferences);
  const { error } = await supabase.from("user_preferences").upsert({ user_id: user.id, preferences, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: "Could not save preferences." }, { status: 500 });
  return NextResponse.json({ preferences, saved: true });
}
