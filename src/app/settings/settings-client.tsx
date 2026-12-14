"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Camera,
  Check,
  FileText,
  KeyRound,
  LogOut,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  User,
  Smartphone
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { changeAccountPassword, signOutAllSessions, updateProfile } from "@/app/auth/actions";

type SettingsTab = "profile" | "security" | "ai" | "preferences" | "notifications" | "legal";

export type StudioPrefs = {
  defaultResolution: "1080p" | "1440p" | "4k";
  defaultFps: 24 | 30 | 60;
  defaultAspect: "16:9" | "9:16" | "4:5" | "1:1";
  defaultSampleRate: 44100 | 48000 | 96000;
  autosaveSeconds: number;
  notifyRenderDone: boolean;
  notifyTeamComments: boolean;
};

export function SettingsClient({
  email,
  providers,
  initialProfile,
  initialPreferences,
  saved,
  error
}: {
  email: string;
  providers: string[];
  initialProfile: {
    displayName: string;
    studioName: string;
    roleTitle: string;
    bio: string;
    website: string;
    timezone: string;
    avatarUrl: string;
    avatarPath: string;
  };
  initialPreferences: StudioPrefs;
  saved?: string;
  error?: string;
}) {
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [avatarPath, setAvatarPath] = useState(initialProfile.avatarPath);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [prefs, setPrefs] = useState<StudioPrefs>(initialPreferences);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState("");
  const [aiProviderStatus, setAiProviderStatus] = useState<{ groq?: { configured: boolean; model: string }; gemini?: { configured: boolean; model: string } } | null>(null);
  const [aiStatusError, setAiStatusError] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaQr, setMfaQr] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaMessage, setMfaMessage] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab !== "ai") return;
    let active = true;
    void fetch("/api/ai", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load AI provider status.");
      if (active) setAiProviderStatus(data.providers);
    }).catch(cause => {
      if (active) setAiStatusError(cause instanceof Error ? cause.message : "Could not load AI provider status.");
    });
    return () => { active = false; };
  }, [tab]);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.mfa.listFactors().then(({ data }) => {
      const verified = data?.totp?.find(factor => factor.status === "verified");
      setMfaEnabled(Boolean(verified));
    });
  }, []);

  async function updatePrefs(patch: Partial<StudioPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    setPrefsSavedMsg("Saving preferences…");
    try {
      const response = await fetch("/api/settings/preferences", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: next })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save preferences.");
      setPrefs(data.preferences);
      setPrefsSavedMsg("Preferences saved to your account.");
    } catch (cause) {
      setPrefsSavedMsg(cause instanceof Error ? cause.message : "Could not save preferences.");
    }
  }

  async function handleMfaEnroll() {
    setMfaBusy(true); setMfaError(""); setMfaMessage("");
    try {
      const supabase = createClient();
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "DRIX Studio authenticator" });
      if (enrollError) throw enrollError;
      setMfaFactorId(data.id);
      setMfaQr(data.totp.qr_code);
      setMfaMessage("Scan the QR code with an authenticator app, then enter its current six-digit code.");
    } catch (cause) { setMfaError(cause instanceof Error ? cause.message : "Could not start MFA enrollment."); }
    finally { setMfaBusy(false); }
  }

  async function handleMfaVerify() {
    if (!mfaFactorId || !/^\d{6}$/.test(mfaCode.trim())) { setMfaError("Enter the six-digit code from your authenticator app."); return; }
    setMfaBusy(true); setMfaError("");
    try {
      const supabase = createClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId: mfaFactorId, challengeId: challenge.id, code: mfaCode.trim() });
      if (verifyError) throw verifyError;
      setMfaEnabled(true); setMfaQr(""); setMfaFactorId(""); setMfaCode("");
      setMfaMessage("Multi-factor authentication is enabled. Future sign-ins require an authenticator code.");
    } catch (cause) { setMfaError(cause instanceof Error ? cause.message : "MFA verification failed."); }
    finally { setMfaBusy(false); }
  }

  async function handleMfaDisable() {
    setMfaBusy(true); setMfaError(""); setMfaMessage("");
    try {
      const supabase = createClient();
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      const factor = data.totp.find(item => item.status === "verified");
      if (!factor) { setMfaEnabled(false); return; }
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
      if (removeError) throw removeError;
      setMfaEnabled(false); setMfaMessage("Authenticator factor removed.");
    } catch (cause) { setMfaError(cause instanceof Error ? cause.message : "Could not remove MFA factor."); }
    finally { setMfaBusy(false); }
  }

  async function handleAvatarUpload(file: File) {
    if (!file.type.startsWith("image/")) return;
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/settings/avatar", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Avatar upload failed.");
      setAvatarPath(result.path);
      setAvatarUrl(result.signedUrl || "");
    } catch (cause) {
      setAvatarError(cause instanceof Error ? cause.message : "Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleClearLocalCache() {
    try {
      localStorage.removeItem("drix_daw_workspace_v2");
      localStorage.removeItem("drix_daw_workspace_v1");
      localStorage.removeItem("drix_daw_custom_presets_v1");
      setPrefsSavedMsg("Local studio caches cleared. Account preferences were preserved.");
    } catch {
      // ignore
    }
  }

  const initials = (initialProfile.displayName || email).slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto max-w-[1120px] space-y-5">
      {error && (
        <div className="rounded-lg border border-[#4a2020] bg-[#1a1010] px-4 py-3 text-[13px] text-[#f0a5a5]">
          {error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-[#1f4230] bg-[#0e1f16] px-4 py-3 text-[13px] text-[#8fd9b2]">
          <Check className="h-4 w-4" />
          {saved === "password"
            ? "Account password updated successfully."
            : "Profile and account settings saved."}
        </div>
      )}
      {prefsSavedMsg && (
        <div className="rounded-lg border border-[#2d2d2d] bg-[#202530] px-4 py-2.5 text-[12.5px] text-[#e0e0e0]">
          {prefsSavedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[230px_1fr]">
        {/* Left Navigation */}
        <nav className="studio-panel h-fit space-y-1 rounded-md border border-[#2c3442] p-2">
          {(
            [
              ["profile", "Profile & Identity", User],
              ["security", "Security & Sign-In", Shield],
              ["ai", "AI Providers", Sparkles],
              ["preferences", "Studio Preferences", Sliders],
              ["notifications", "Notifications & Cache", Bell],
              ["legal", "Legal & Policies", FileText]
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                tab === id
                  ? "bg-[#b83b44] text-white hover:bg-[#ca4a53]"
                  : "text-[#a0a0a0] hover:bg-[#272e3c] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* Right Panel */}
        <div className="space-y-5">
          {tab === "profile" && (
            <section className="studio-panel rounded-md border border-[#2c3442] p-6">
              <div className="border-b border-[#2a313f] pb-4">
                <h2 className="text-[16px] font-semibold text-white">Creator Profile</h2>
                <p className="mt-0.5 text-[12.5px] text-[#888888]">
                  Manage how your name, studio brand, and avatar appear across projects and team reviews.
                </p>
              </div>

              <form action={updateProfile} className="mt-5 space-y-5">
                <input type="hidden" name="avatar_url" value={avatarPath} />

                {avatarError && <p role="alert" className="text-xs text-[#f0a5a5]">{avatarError}</p>}
                <div className="flex flex-wrap items-center gap-4">
                  <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[#323232] bg-[#252b38] text-[18px] font-semibold text-white">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) void handleAvatarUpload(f);
                        }}
                      />
                      <button
                        type="button"
                        disabled={uploadingAvatar}
                        onClick={() => fileRef.current?.click()}
                        className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-white cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        {uploadingAvatar ? "Uploading…" : "Upload Photo"}
                      </button>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => { void fetch("/api/settings/avatar", { method: "DELETE" }).then(() => { setAvatarUrl(""); setAvatarPath(""); }); }}
                          className="h-8 rounded-md px-2.5 text-[12px] text-[#888] hover:text-white cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[11.5px] text-[#757575]">PNG, JPG or WebP · Click Save Profile to apply.</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Full Name</span>
                    <input
                      name="display_name"
                      defaultValue={initialProfile.displayName}
                      placeholder="Your name"
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Email Address</span>
                    <input
                      value={email}
                      disabled
                      className="h-9 w-full rounded-md border border-[#2a313f] bg-[#1b2028] px-3 text-[13px] text-[#808080]"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Studio / Organization Name</span>
                    <input
                      name="studio_name"
                      defaultValue={initialProfile.studioName}
                      placeholder="e.g. Drixel Labs Production"
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Role / Title</span>
                    <input
                      name="role_title"
                      defaultValue={initialProfile.roleTitle}
                      placeholder="e.g. Video Editor, Producer, Audio Engineer"
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Website / Channel URL</span>
                    <input
                      name="website"
                      defaultValue={initialProfile.website}
                      placeholder="https://youtube.com/@yourchannel"
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] font-medium text-[#b5b5b5]">Time Zone</span>
                    <select
                      name="timezone"
                      defaultValue={initialProfile.timezone || "Africa/Johannesburg"}
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    >
                      <option value="Africa/Johannesburg">Africa / Johannesburg (SAST)</option>
                      <option value="UTC">UTC</option>
                      <option value="Europe/London">Europe / London (GMT/BST)</option>
                      <option value="America/New_York">America / New York (EST/EDT)</option>
                      <option value="America/Los_Angeles">America / Los Angeles (PST/PDT)</option>
                      <option value="Asia/Dubai">Asia / Dubai (GST)</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium text-[#b5b5b5]">Bio / Production Credits</span>
                  <textarea
                    name="bio"
                    rows={3}
                    defaultValue={initialProfile.bio}
                    placeholder="Short creator bio or studio credits..."
                    className="w-full rounded-md border border-[#343d4f] bg-[#11141a] p-3 text-[13px] text-white"
                  />
                </label>

                <div className="flex justify-end border-t border-[#2a313f] pt-4">
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-[#b83b44] px-5 text-[13px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </section>
          )}

          {tab === "security" && (
            <div className="space-y-4">
              <section className="studio-panel rounded-md border border-[#2c3442] p-6">
                <h2 className="text-[15.5px] font-semibold text-white">Connected Sign-In Methods</h2>
                <p className="mt-1 text-[12.5px] text-[#858585]">
                  Authentication providers linked to <strong>{email}</strong>.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["email", "google", "azure"].map(p => {
                    const active = providers.includes(p);
                    return (
                      <div
                        key={p}
                        className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[12.5px] ${
                          active
                            ? "border-[#3a3a3a] bg-[#252b38] text-white"
                            : "border-[#2a313f] bg-[#181c24] text-[#666]"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${active ? "bg-[#30a46c]" : "bg-[#444]"}`} />
                        {p === "azure" ? "Microsoft" : p === "google" ? "Google" : "Email & Password"}
                        <span className="text-[11px] text-[#888]">{active ? "Connected" : "Available"}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-6">
                <div className="flex items-center gap-2"><Smartphone className="h-4 w-4 text-[#d0a1a4]"/><h3 className="text-[15px] font-semibold text-white">Authenticator multi-factor authentication</h3></div>
                <p className="text-[12px] text-[#858585]">Protect sign-ins with a time-based code from an authenticator app. DRIX Studio checks the second factor before allowing access to authenticated pages.</p>
                <div className="flex items-center gap-2 text-xs"><span className={`h-2 w-2 rounded-full ${mfaEnabled ? "bg-emerald-400" : "bg-[#777]"}`}/><span className="text-[#d8dce3]">{mfaEnabled ? "Authenticator enabled" : "Authenticator not enabled"}</span></div>
                {mfaQr && <div className="flex flex-wrap items-start gap-4 rounded-md border border-[#343d4f] bg-[#11141a] p-4">
                  <img src={mfaQr} alt="Authenticator enrollment QR code" className="h-40 w-40 bg-white p-2"/>
                  <div className="min-w-[210px] flex-1 space-y-2"><p className="text-xs text-[#c4cbd5]">Scan this code, then verify the current code to finish setup.</p><input value={mfaCode} onChange={e => setMfaCode(e.target.value.replace(/\D/g, "").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className="h-9 w-full rounded border border-[#343d4f] bg-[#1b2028] px-3 text-sm tracking-[.25em] text-white"/><button type="button" disabled={mfaBusy} onClick={() => void handleMfaVerify()} className="h-9 rounded bg-[#b83b44] px-4 text-xs font-medium text-white disabled:opacity-50">{mfaBusy ? "Verifying…" : "Verify & enable"}</button></div>
                </div>}
                {mfaError && <p role="alert" className="text-xs text-[#f0a5a5]">{mfaError}</p>}
                {mfaMessage && <p role="status" className="text-xs text-emerald-300">{mfaMessage}</p>}
                {!mfaQr && <div className="flex flex-wrap gap-2">{!mfaEnabled ? <button type="button" disabled={mfaBusy} onClick={() => void handleMfaEnroll()} className="h-9 rounded bg-[#b83b44] px-4 text-xs font-medium text-white disabled:opacity-50">{mfaBusy ? "Preparing…" : "Set up authenticator"}</button> : <button type="button" disabled={mfaBusy} onClick={() => void handleMfaDisable()} className="h-9 rounded border border-[#5a2828] px-4 text-xs text-[#f0aaaa] disabled:opacity-50">Remove authenticator</button>}</div>}
              </section>

              <section className="studio-panel rounded-md border border-[#2c3442] p-6">
                <div className="flex items-center gap-2 text-[15.5px] font-semibold text-white">
                  <KeyRound className="h-4 w-4" /> Change Password
                </div>
                <form action={changeAccountPassword} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a8a8a8]">New Password (min 8 chars)</span>
                    <input
                      type="password"
                      name="new_password"
                      required
                      minLength={8}
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a8a8a8]">Confirm New Password</span>
                    <input
                      type="password"
                      name="confirm_password"
                      required
                      minLength={8}
                      className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                    />
                  </label>
                  <div className="sm:col-span-2 flex justify-end pt-2">
                    <button
                      type="submit"
                      className="h-9 rounded-md bg-[#b83b44] px-4 text-[12.5px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                    >
                      Update Password
                    </button>
                  </div>
                </form>
              </section>

              <section className="studio-panel flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#3a2222] p-5">
                <div>
                  <h3 className="text-[14px] font-semibold text-white">Active Sessions</h3>
                  <p className="text-[12px] text-[#8a8a8a]">
                    Sign out of DRIX STUDIO across all browsers and desktop installations.
                  </p>
                </div>
                <form action={signOutAllSessions}>
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#5a2828] bg-[#241212] px-4 text-[12.5px] font-medium text-[#f2a2a4] hover:bg-[#311717] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out Everywhere
                  </button>
                </form>
              </section>
            </div>
          )}

          {tab === "ai" && (
            <section className="studio-panel space-y-5 rounded-md border border-[#2c3442] p-6">
              <div className="border-b border-[#2a313f] pb-3">
                <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#d0a1a4]"/><h2 className="text-[15.5px] font-semibold text-white">DRIX AI Core</h2></div>
                <p className="mt-1 text-[12.5px] text-[#858585]">DRIX STUDIO uses Groq and Google Gemini as its only hosted AI providers. Provider routing is handled centrally by the server.</p>
              </div>
              {aiStatusError && <p role="alert" className="text-xs text-[#f0a5a5]">{aiStatusError}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {(["groq", "gemini"] as const).map(provider => {
                  const info = aiProviderStatus?.[provider];
                  return (
                    <div key={provider} className="rounded-lg border border-[#343d4f] bg-[#181c24] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">{provider === "groq" ? "Groq" : "Google Gemini"}</h3>
                        <span className={`rounded-full px-2 py-1 text-[10px] ${info?.configured ? "bg-emerald-950 text-emerald-300" : "bg-amber-950 text-amber-300"}`}>{info ? info.configured ? "Configured" : "Missing key" : "Checking…"}</span>
                      </div>
                      <p className="mt-2 text-[12px] text-[#a8b0bd]">Model: {info?.model || "—"}</p>
                    </div>
                  );
                })}
              </div>
              <div className="rounded-lg border border-[#343d4f] bg-[#11141a] p-4">
                <h3 className="text-[13px] font-semibold text-white">Server configuration</h3>
                <p className="mt-1 text-[12px] leading-5 text-[#9299a5]">Add GROQ_API_KEY and GEMINI_API_KEY in your deployment environment or local .env.local file. Never put either key in a NEXT_PUBLIC variable or browser storage. Restart/redeploy the server after changing keys.</p>
                <p className="mt-2 text-[11px] text-[#7f8998]">Automatic routing sends scene and continuity reasoning to Gemini first, and fast assistant/editing commands to Groq first. If the selected provider is unavailable, DRIX AI tries the other configured provider.</p>
              </div>
            </section>
          )}

          {tab === "preferences" && (
            <section className="studio-panel space-y-5 rounded-md border border-[#2c3442] p-6">
              <div className="border-b border-[#2a313f] pb-3">
                <h2 className="text-[15.5px] font-semibold text-white">Default Production Preferences</h2>
                <p className="text-[12.5px] text-[#858585]">
                  Applied across new projects, video timelines, and audio mastering sessions.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a8a8a8]">Default Export Resolution</span>
                  <select
                    value={prefs.defaultResolution}
                    onChange={e => updatePrefs({ defaultResolution: e.target.value as StudioPrefs["defaultResolution"] })}
                    className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                  >
                    <option value="1080p">1080p Full HD</option>
                    <option value="1440p">1440p QHD</option>
                    <option value="4k">4K UHD</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a8a8a8]">Default Frame Rate</span>
                  <select
                    value={prefs.defaultFps}
                    onChange={e => updatePrefs({ defaultFps: Number(e.target.value) as StudioPrefs["defaultFps"] })}
                    className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                  >
                    <option value={24}>24 fps (Cinema)</option>
                    <option value={30}>30 fps (Standard)</option>
                    <option value={60}>60 fps (Broadcast / Smooth)</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a8a8a8]">Default Audio Sample Rate</span>
                  <select
                    value={prefs.defaultSampleRate}
                    onChange={e =>
                      updatePrefs({ defaultSampleRate: Number(e.target.value) as StudioPrefs["defaultSampleRate"] })
                    }
                    className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                  >
                    <option value={44100}>44.1 kHz (Music / CD)</option>
                    <option value={48000}>48 kHz (Video / Broadcast)</option>
                    <option value={96000}>96 kHz (Hi-Res Mastering)</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a8a8a8]">Auto-Save Interval (seconds)</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={prefs.autosaveSeconds}
                    onChange={e => setPrefs(prev => ({ ...prev, autosaveSeconds: Number(e.target.value) }))}
                    onBlur={() => void updatePrefs({ autosaveSeconds: prefs.autosaveSeconds })}
                    className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                  />
                </label>
              </div>
              <label className="flex items-center justify-between rounded-lg border border-[#2c3442] bg-[#181c24] px-4 py-3 text-[13px] text-[#d4d4d4]">
                <span>Auto-save is applied to the video editor using the interval above.</span>
                <span className="text-[11px] text-[#8b94a2]">Active</span>
              </label>
            </section>
          )}

          {tab === "notifications" && (
            <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-6">
              <h2 className="text-[15.5px] font-semibold text-white">Notifications & Local Storage</h2>
              {(
                [
                  ["notifyRenderDone", "In-app alert when cloud exports finish rendering"],
                  ["notifyTeamComments", "In-app alerts for team review notes & approvals"]
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-[#2c3442] bg-[#181c24] px-4 py-3 text-[13px] text-[#d4d4d4]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={e => updatePrefs({ [key]: e.target.checked })}
                    className="accent-[#ca4a53]"
                  />
                </label>
              ))}

              <div className="flex items-center justify-between rounded-lg border border-[#343d4f] bg-[#181c24] p-4">
                <div>
                  <div className="text-[13px] font-medium text-white">Reset Local Studio Cache</div>
                  <div className="text-[12px] text-[#808080]">
                    Clears saved DAW session cache and local custom presets without touching cloud projects.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearLocalCache}
                  className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] text-[#e0e0e0] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear Cache
                </button>
              </div>
            </section>
          )}

          {tab === "legal" && (
            <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-6">
              <h2 className="text-[15.5px] font-semibold text-white">Legal Documents & Platform Policies</h2>
              <p className="text-[12.5px] text-[#888888]">
                Review DRIX STUDIO&apos;s terms, privacy protections, content ownership rules, and cookie practices.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { href: "/legal/terms", title: "Terms & Conditions", desc: "Usage rights, creator content ownership, billing & SLA." },
                  { href: "/legal/privacy", title: "Privacy Policy", desc: "How we protect your media files, OAuth & camera/mic data." },
                  { href: "/legal/cookies", title: "Cookie & Storage Policy", desc: "Session cookies and local DAW/editor state persistence." }
                ].map(item => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="studio-card block rounded-lg p-4 transition-colors hover:border-[#444]"
                  >
                    <div className="text-[13.5px] font-semibold text-white">{item.title}</div>
                    <p className="mt-1 text-[12px] text-[#858585]">{item.desc}</p>
                    <span className="mt-3 inline-block text-[12px] font-medium text-[#e0e0e0]">Read policy →</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
