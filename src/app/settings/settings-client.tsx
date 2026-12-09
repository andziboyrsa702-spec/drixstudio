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
  Trash2,
  User
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { changeAccountPassword, signOutAllSessions, updateProfile } from "@/app/auth/actions";

type SettingsTab = "profile" | "security" | "preferences" | "notifications" | "legal";

type StudioPrefs = {
  defaultResolution: "1080p" | "1440p" | "4k";
  defaultFps: 24 | 30 | 60;
  defaultAspect: "16:9" | "9:16" | "4:5" | "1:1";
  defaultSampleRate: 44100 | 48000 | 96000;
  autosaveSeconds: number;
  hardwareAccel: boolean;
  emailRenderDone: boolean;
  emailTeamComments: boolean;
  emailProductUpdates: boolean;
};

const PREFS_KEY = "drix_studio_user_prefs_v1";

const DEFAULT_PREFS: StudioPrefs = {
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

export function SettingsClient({
  userId,
  email,
  providers,
  initialProfile,
  saved,
  error
}: {
  userId: string;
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
  };
  saved?: string;
  error?: string;
}) {
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [prefs, setPrefs] = useState<StudioPrefs>(DEFAULT_PREFS);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<StudioPrefs>) });
    } catch {
      // ignore
    }
  }, []);

  function updatePrefs(patch: Partial<StudioPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      setPrefsSavedMsg("Preferences saved");
      setTimeout(() => setPrefsSavedMsg(""), 2000);
    } catch {
      // ignore
    }
  }

  async function handleAvatarUpload(file: File) {
    if (!file.type.startsWith("image/")) return;
    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const objectPath = `avatars/${userId}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, file, { contentType: file.type, upsert: true });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage
        .from("project-media")
        .createSignedUrl(objectPath, 60 * 60 * 24 * 30);
      if (signed?.signedUrl) {
        setAvatarUrl(signed.signedUrl);
      }
    } catch {
      // Fallback to local data URL if storage bucket denies avatar path
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") setAvatarUrl(reader.result);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleClearLocalCache() {
    try {
      localStorage.removeItem("drix_daw_workspace_v1");
      localStorage.removeItem("drix_daw_custom_presets_v1");
      localStorage.removeItem(PREFS_KEY);
      setPrefsSavedMsg("Local studio caches cleared.");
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
                <input type="hidden" name="avatar_url" value={avatarUrl} />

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
                          onClick={() => setAvatarUrl("")}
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
                    onChange={e => updatePrefs({ autosaveSeconds: Number(e.target.value) })}
                    className="h-9 w-full rounded-md border border-[#343d4f] bg-[#11141a] px-3 text-[13px] text-white"
                  />
                </label>
              </div>
              <label className="flex items-center justify-between rounded-lg border border-[#2c3442] bg-[#181c24] px-4 py-3 text-[13px] text-[#d4d4d4]">
                <span>Hardware-Accelerated Canvas & Web Audio Monitoring</span>
                <input
                  type="checkbox"
                  checked={prefs.hardwareAccel}
                  onChange={e => updatePrefs({ hardwareAccel: e.target.checked })}
                  className="accent-[#ca4a53]"
                />
              </label>
            </section>
          )}

          {tab === "notifications" && (
            <section className="studio-panel space-y-4 rounded-md border border-[#2c3442] p-6">
              <h2 className="text-[15.5px] font-semibold text-white">Notifications & Local Storage</h2>
              {(
                [
                  ["emailRenderDone", "Email me when cloud exports finish rendering"],
                  ["emailTeamComments", "Notify me on new team review notes & approvals"],
                  ["emailProductUpdates", "DRIX STUDIO platform updates & release notes"]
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
