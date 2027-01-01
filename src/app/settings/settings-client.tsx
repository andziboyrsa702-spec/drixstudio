"use client";
import {clearEditorMediaCache} from "@/lib/drix-media-cache";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Bell,
  Building2,
  Camera,
  Check,
  Copy,
  CreditCard,
  Database,
  Download,
  Eye,
  Film,
  HardDrive,
  KeyRound,
  Layers,
  Link2,
  LogOut,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  Smartphone,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { changeAccountPassword, signOutAllSessions, updateProfile } from "@/app/auth/actions";
import {
  DEFAULT_PLATFORM_PREFERENCES,
  formatExportFilenamePreview,
  parseImportedSettingsProfile,
  searchSettings,
  serializeSettingsProfile,
  SETTINGS_CATEGORIES,
  type PlatformPreferences,
  type SettingsCategoryId,
} from "@/lib/platform-settings-engine";
import { formatBytes } from "@/lib/timecode";

type SettingsProfileRecord = {
  id: string;
  name: string;
  version: number;
  preferences: PlatformPreferences;
  is_default: boolean;
  updated_at: string;
};

type DiagnosticCheck = {
  id: string;
  label: string;
  status: "healthy" | "warning" | "error" | "info";
  detail: string;
};

type ConnectionRow = {
  platform: string;
  accountName: string;
  authMethod: string;
  liveReady: boolean;
  expiresAt: string | null;
};

const CATEGORY_ICONS: Record<SettingsCategoryId, React.ComponentType<{ className?: string }>> = {
  account: User,
  workspace: Building2,
  creative: Layers,
  production: Film,
  brand: Palette,
  storage: HardDrive,
  integrations: Link2,
  publishing: Send,
  notifications: Bell,
  security: Shield,
  accessibility: Eye,
  data: Database,
  subscription: CreditCard,
  diagnostics: Activity,
};

const GROUPS: ReadonlyArray<string> = [
  "Identity & Org",
  "Production",
  "Ecosystem",
  "Security & System",
];

function ScopeTag({ scope }: { scope: string }) {
  return (
    <span className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wide text-[#a1a1aa]">
      {scope}
    </span>
  );
}

export function SettingsClient({
  email,
  providers,
  initialProfile,
  initialPreferences,
  initialSection,
  planSummary,
  saved,
  error,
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
  initialPreferences: PlatformPreferences;
  initialSection?: string;
  planSummary: {
    tierName: string;
    monthlyUsd: number;
    projectCount: number;
    maxProjects: number | null;
    storageBytes: number;
    teamSeats: number;
    maxExportResolution: string;
  };
  saved?: string;
  error?: string;
}) {
  const validInitial = SETTINGS_CATEGORIES.some(c => c.id === initialSection)
    ? (initialSection as SettingsCategoryId)
    : "account";
  const [tab, setTab] = useState<SettingsCategoryId>(validInitial);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedControl, setHighlightedControl] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<PlatformPreferences>(initialPreferences);
  const [savedPrefs, setSavedPrefs] = useState<PlatformPreferences>(initialPreferences);
  const [prefsStatus, setPrefsStatus] = useState("");
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [avatarPath, setAvatarPath] = useState(initialProfile.avatarPath);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const importProfileRef = useRef<HTMLInputElement>(null);

  // MFA state (preserved)
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaQr, setMfaQr] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaMessage, setMfaMessage] = useState("");
  const [mfaError, setMfaError] = useState("");

  // Workspace governance state
  const [wsName, setWsName] = useState(initialProfile.studioName || "DRIX Workspace");
  const [wsDesc, setWsDesc] = useState("");
  const [wsTimezone, setWsTimezone] = useState(initialProfile.timezone || "Africa/Johannesburg");
  const [wsEnforce, setWsEnforce] = useState(false);
  const [wsMigrationPending, setWsMigrationPending] = useState(false);
  const [wsStatus, setWsStatus] = useState("");

  // Settings profiles state
  const [profiles, setProfiles] = useState<SettingsProfileRecord[]>([]);
  const [profileMigrationPending, setProfileMigrationPending] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");

  // Integrations & diagnostics
  const [connections, setConnections] = useState<ConnectionRow[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [diagnostics, setDiagnostics] = useState<{
    checkedAt: string;
    appVersion: string;
    runtime: string;
    checks: DiagnosticCheck[];
  } | null>(null);
  const [loadingDiag, setLoadingDiag] = useState(false);

  // Account closure confirmation
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [closureRequested, setClosureRequested] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(prefs) !== JSON.stringify(savedPrefs),
    [prefs, savedPrefs]
  );

  const searchResults = useMemo(() => searchSettings(searchQuery), [searchQuery]);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.mfa.listFactors().then(({ data }) => {
      setMfaEnabled(Boolean(data?.totp?.find(f => f.status === "verified")));
    });
  }, []);

  useEffect(() => {
    if (tab === "workspace") {
      void fetch("/api/settings/workspace", { cache: "no-store" })
        .then(r => r.json())
        .then(data => {
          setWsMigrationPending(Boolean(data.migrationPending));
          if (data.workspace) {
            setWsName(data.workspace.name || "");
            setWsDesc(data.workspace.description || "");
            setWsTimezone(data.workspace.default_timezone || "Africa/Johannesburg");
          }
          setWsEnforce(Boolean(data.enforceDefaults));
        })
        .catch(() => {});
    } else if (tab === "integrations") {
      setLoadingConnections(true);
      void fetch("/api/publishing/connections", { cache: "no-store" })
        .then(r => r.json())
        .then(data => setConnections(Array.isArray(data.connections) ? data.connections : []))
        .catch(() => setConnections([]))
        .finally(() => setLoadingConnections(false));
    } else if (tab === "diagnostics") {
      void refreshDiagnostics();
    } else if (tab === "production" || tab === "creative") {
      void loadProfiles();
    }
  }, [tab]);

  async function loadProfiles() {
    try {
      const res = await fetch("/api/settings/profiles", { cache: "no-store" });
      const data = await res.json();
      setProfileMigrationPending(Boolean(data.migrationPending));
      if (Array.isArray(data.profiles)) setProfiles(data.profiles);
    } catch {
      // ignore
    }
  }

  async function refreshDiagnostics() {
    setLoadingDiag(true);
    try {
      const res = await fetch("/api/settings/diagnostics", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) setDiagnostics(data);
    } finally {
      setLoadingDiag(false);
    }
  }

  async function savePreferences(next: PlatformPreferences = prefs) {
    setSavingPrefs(true);
    setPrefsStatus("Updating your workspace settings…");
    try {
      const res = await fetch("/api/settings/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save preferences.");
      setPrefs(data.preferences);
      setSavedPrefs(data.preferences);
      setPrefsStatus("Settings saved to your account.");
    } catch (cause) {
      setPrefsStatus(cause instanceof Error ? cause.message : "Could not save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  }

  function patchPrefs(patch: Partial<PlatformPreferences>) {
    setPrefs(prev => ({ ...prev, ...patch }));
  }

  function resetProductionDefaults() {
    patchPrefs({
      defaultResolution: DEFAULT_PLATFORM_PREFERENCES.defaultResolution,
      defaultFps: DEFAULT_PLATFORM_PREFERENCES.defaultFps,
      defaultAspect: DEFAULT_PLATFORM_PREFERENCES.defaultAspect,
      defaultSampleRate: DEFAULT_PLATFORM_PREFERENCES.defaultSampleRate,
      autosaveSeconds: DEFAULT_PLATFORM_PREFERENCES.autosaveSeconds,
      exportCodec: DEFAULT_PLATFORM_PREFERENCES.exportCodec,
      exportBitrateMbps: DEFAULT_PLATFORM_PREFERENCES.exportBitrateMbps,
      renderQuality: DEFAULT_PLATFORM_PREFERENCES.renderQuality,
      audioFormat: DEFAULT_PLATFORM_PREFERENCES.audioFormat,
      exportNamingTemplate: DEFAULT_PLATFORM_PREFERENCES.exportNamingTemplate,
    });
    setPrefsStatus("Defaults staged. Click Save Changes to persist.");
  }

  async function saveWorkspaceSettings() {
    setWsStatus("Saving workspace policy…");
    try {
      const res = await fetch("/api/settings/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wsName,
          description: wsDesc,
          default_timezone: wsTimezone,
          enforceDefaults: wsEnforce,
          settings: prefs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save workspace settings.");
      setWsStatus("Workspace defaults updated.");
    } catch (cause) {
      setWsStatus(cause instanceof Error ? cause.message : "Could not save workspace settings.");
    }
  }

  async function createProfile(nameOverride?: string, prefsOverride?: PlatformPreferences) {
    const name = (nameOverride ?? newProfileName).trim();
    if (!name) return;
    setPrefsStatus("Saving settings profile…");
    try {
      const res = await fetch("/api/settings/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, preferences: prefsOverride ?? prefs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create profile.");
      setNewProfileName("");
      setProfiles(prev => [data.profile, ...prev]);
      setPrefsStatus(`Profile "${name}" saved.`);
    } catch (cause) {
      setPrefsStatus(cause instanceof Error ? cause.message : "Could not create profile.");
    }
  }

  async function deleteProfile(id: string) {
    if (!window.confirm("Delete this saved settings profile?")) return;
    const res = await fetch(`/api/settings/profiles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setProfiles(prev => prev.filter(p => p.id !== id));
  }

  function exportProfileJson(name: string, preferences: PlatformPreferences) {
    const payload = serializeSettingsProfile(name, preferences);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-profile"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportProfile(file: File) {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const parsed = parseImportedSettingsProfile(json);
      if (!parsed.ok) {
        setPrefsStatus(parsed.error);
        return;
      }
      setPrefs(parsed.profile.preferences);
      setPrefsStatus(`Imported "${parsed.profile.name}". Click Save Changes to apply.`);
      if (!profileMigrationPending) {
        await createProfile(parsed.profile.name, parsed.profile.preferences);
      }
    } catch {
      setPrefsStatus("Could not read profile JSON file.");
    }
  }

  async function handleAvatarUpload(file: File) {
    if (!file.type.startsWith("image/")) return;
    setUploadingAvatar(true);
    setAvatarError("");
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch("/api/settings/avatar", { method: "POST", body: form });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Avatar upload failed.");
      setAvatarPath(result.path);
      setAvatarUrl(result.signedUrl || "");
    } catch (cause) {
      setAvatarError(cause instanceof Error ? cause.message : "Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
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
      setMfaMessage("Multi-factor authentication is enabled.");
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

  function handleClearLocalCache() {
    try {
      localStorage.removeItem("drix_daw_workspace_v2");
      localStorage.removeItem("drix_daw_workspace_v1");
      localStorage.removeItem("drix_daw_custom_presets_v1");
      setPrefsStatus("Local studio caches cleared. Cloud projects and account settings were preserved.");
    } catch {
      setPrefsStatus("Could not access browser storage.");
    }
  }

  function downloadDiagnostics() {
    if (!diagnostics) return;
    const blob = new Blob([JSON.stringify(diagnostics, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `drix-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeCategory = SETTINGS_CATEGORIES.find(c => c.id === tab) ?? SETTINGS_CATEGORIES[0];
  const initials = (initialProfile.displayName || email).slice(0, 2).toUpperCase();
  const fieldCls = "h-9 w-full rounded-[12px] border border-white/[0.11] bg-black/30 px-3 text-[13px] text-[#fbf9fc] placeholder:text-[#7f7682] focus:border-[#ff5468]/60 focus:outline-none";

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Status banners */}
      {error && (
        <div role="alert" className="rounded-[18px] border border-[#ff5468]/45 bg-[#ff5468]/10 px-4 py-3 text-[12.5px] text-[#ff8a97] backdrop-blur-xl">
          {error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-2 rounded-[18px] border border-[#34d373]/30 bg-[#34d373]/10 px-4 py-3 text-[12.5px] text-[#6ee7a0] backdrop-blur-xl">
          <Check className="h-4 w-4" />
          {saved === "password" ? "Account password updated successfully." : "Profile and account settings saved."}
        </div>
      )}
      {prefsStatus && (
        <div role="status" className="flex items-center justify-between rounded-[18px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] px-4 py-2.5 text-[12px] text-[#fbf9fc] backdrop-blur-xl">
          <span>{prefsStatus}</span>
          <button type="button" onClick={() => setPrefsStatus("")} className="text-[11px] text-[#b3aab6] hover:text-white cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Unsaved changes bar */}
      {isDirty && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/[0.14] bg-[rgba(24,12,18,0.82)] px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_-14px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
          <div className="flex items-center gap-2 text-[12.5px] text-[#fbf9fc]">
            <span className="h-2 w-2 rounded-full bg-[#ff5468] shadow-[0_0_8px_#ff5468]" />
            You have unsaved preference changes.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrefs(savedPrefs)}
              className="h-8 rounded-full border border-white/[0.14] bg-white/[0.07] px-3.5 text-[12px] font-medium text-[#d8cedb] hover:bg-white/[0.12] hover:text-white cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => void savePreferences()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ff8090]/55 bg-gradient-to-b from-[#ff5468] to-[#c4122f] px-4 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_8px_20px_-6px_rgba(224,32,58,0.6)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {savingPrefs ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[265px_1fr]">
        {/* Persistent hierarchical left nav */}
        <aside className="space-y-3 rounded-[24px] border border-white/[0.10] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-white/[0.02] p-3.5 h-fit shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_50px_-18px_rgba(0,0,0,0.8)] backdrop-blur-2xl lg:sticky lg:top-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#71717a]" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search settings…"
              aria-label="Search settings"
              className="h-8 w-full rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] pl-8 pr-2.5 text-[12px] text-[#f5f5f7] placeholder:text-[#71717a] focus:border-white/[0.13] focus:outline-none"
            />
          </div>

          {searchQuery.trim() ? (
            <div className="space-y-1">
              <div className="px-2 text-[10px] font-medium uppercase tracking-wider text-[#71717a]">
                {searchResults.length} match{searchResults.length === 1 ? "" : "es"}
              </div>
              {searchResults.map(hit => (
                <button
                  key={`${hit.categoryId}-${hit.controlId}`}
                  type="button"
                  onClick={() => {
                    setTab(hit.categoryId);
                    setHighlightedControl(hit.controlId);
                    setSearchQuery("");
                  }}
                  className="w-full rounded-md px-2.5 py-2 text-left hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  <div className="text-[12px] font-medium text-[#f5f5f7]">{hit.label}</div>
                  <div className="text-[10.5px] text-[#71717a]">{hit.categoryLabel}</div>
                </button>
              ))}
              {searchResults.length === 0 && (
                <p className="px-2 py-3 text-[11.5px] text-[#71717a]">No matching controls found.</p>
              )}
            </div>
          ) : (
            <nav className="space-y-4">
              {GROUPS.map(group => (
                <div key={group} className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#71717a]">
                    {group}
                  </div>
                  {SETTINGS_CATEGORIES.filter(c => c.group === group).map(cat => {
                    const Icon = CATEGORY_ICONS[cat.id];
                    const active = tab === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setTab(cat.id);
                          setHighlightedControl(null);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                          active
                            ? "bg-[rgba(18,18,24,0.58)] font-medium text-white"
                            : "text-[#a1a1aa] hover:bg-[rgba(8,8,12,0.68)] hover:text-[#f5f5f7]"
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#ff453a]" : "text-[#71717a]"}`} />
                        <span className="truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          )}
        </aside>

        {/* Right content surface */}
        <main className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-[#f5f5f7]">{activeCategory.label}</h2>
              <p className="mt-0.5 text-[12.5px] text-[#71717a]">{activeCategory.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <ScopeTag scope="personal" />
              <span className="text-[10.5px] text-[#71717a]">Overrides workspace defaults unless enforced</span>
            </div>
          </div>

          {/* 1. ACCOUNT & IDENTITY */}
          {tab === "account" && (
            <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <form action={updateProfile} className="space-y-5">
                <input type="hidden" name="avatar_url" value={avatarPath} />
                {avatarError && <p role="alert" className="text-xs text-[#ff453a]">{avatarError}</p>}
                <div className="flex flex-wrap items-center gap-4 border-b border-white/[0.09] pb-5">
                  <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[18px] font-semibold text-white">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                    ) : initials}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void handleAvatarUpload(f); }} />
                      <button type="button" disabled={uploadingAvatar} onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#f5f5f7] hover:border-white/[0.13] cursor-pointer">
                        <Camera className="h-3.5 w-3.5" /> {uploadingAvatar ? "Uploading…" : "Upload Photo"}
                      </button>
                      {avatarUrl && (
                        <button type="button" onClick={() => { void fetch("/api/settings/avatar", { method: "DELETE" }).then(() => { setAvatarUrl(""); setAvatarPath(""); }); }} className="h-8 rounded-md px-2.5 text-[12px] text-[#71717a] hover:text-white cursor-pointer">
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#71717a]">PNG, JPG or WebP up to 5 MB · Stored in private user storage.</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={`space-y-1.5 ${highlightedControl === "display_name" ? "ring-1 ring-[#ff3746]/45 rounded p-1" : ""}`}>
                    <span className="text-[12px] text-[#a1a1aa]">Full Name</span>
                    <input name="display_name" defaultValue={initialProfile.displayName} className={fieldCls} />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Email Address</span>
                    <input value={email} disabled className="h-9 w-full rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 text-[13px] text-[#71717a]" />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Studio / Organisation Name</span>
                    <input name="studio_name" defaultValue={initialProfile.studioName} className={fieldCls} />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Role / Title</span>
                    <input name="role_title" defaultValue={initialProfile.roleTitle} placeholder="e.g. Executive Producer" className={fieldCls} />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Website / Channel URL</span>
                    <input name="website" defaultValue={initialProfile.website} placeholder="https://" className={fieldCls} />
                  </label>
                  <label className={`space-y-1.5 ${highlightedControl === "timezone" ? "ring-1 ring-[#ff3746]/45 rounded p-1" : ""}`}>
                    <span className="text-[12px] text-[#a1a1aa]">Time Zone</span>
                    <select name="timezone" defaultValue={initialProfile.timezone || "Africa/Johannesburg"} className={fieldCls}>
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
                  <span className="text-[12px] text-[#a1a1aa]">Bio / Production Credits</span>
                  <textarea name="bio" rows={3} defaultValue={initialProfile.bio} className="w-full rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-[13px] text-[#f5f5f7] focus:border-white/[0.13] focus:outline-none" />
                </label>

                <div className="flex justify-end border-t border-white/[0.09] pt-4">
                  <button type="submit" className="h-9 rounded-md bg-[#d11a2a] px-5 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
                    Save Profile
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 2. WORKSPACE MANAGEMENT */}
          {tab === "workspace" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              {wsMigrationPending && (
                <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3.5 py-2.5 text-[12px] text-[#ffd60a]">
                  Workspace governance policies are temporarily unavailable. Please try again later.
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="flex items-center justify-between text-[12px] text-[#a1a1aa]">Workspace Name <ScopeTag scope="workspace" /></span>
                  <input value={wsName} onChange={e => setWsName(e.target.value)} className={fieldCls} />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Default Organisation Time Zone</span>
                  <select value={wsTimezone} onChange={e => setWsTimezone(e.target.value)} className={fieldCls}>
                    <option value="Africa/Johannesburg">Africa / Johannesburg (SAST)</option>
                    <option value="UTC">UTC</option>
                    <option value="Europe/London">Europe / London</option>
                    <option value="America/New_York">America / New York</option>
                    <option value="America/Los_Angeles">America / Los Angeles</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1.5">
                <span className="text-[12px] text-[#a1a1aa]">Organisation Description</span>
                <textarea rows={2} value={wsDesc} onChange={e => setWsDesc(e.target.value)} placeholder="Internal description of this studio workspace…" className="w-full rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-[13px] text-[#f5f5f7]" />
              </label>
              <label className="flex items-center justify-between gap-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                <div>
                  <div className="font-medium text-[#f5f5f7]">Enforce workspace production defaults</div>
                  <div className="text-[11px] text-[#71717a]">Precedence order: app-default → workspace → project → personal → device. When enabled, workspace values lock overrides.</div>
                </div>
                <input type="checkbox" checked={wsEnforce} onChange={e => setWsEnforce(e.target.checked)} className="accent-[#d11a2a]" />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.09] pt-4">
                <span className="text-[12px] text-[#a1a1aa]">{wsStatus || "Manage members and roles inside Team Workspace."}</span>
                <div className="flex items-center gap-2">
                  <Link href="/team" className="inline-flex h-8 items-center rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7] hover:border-white/[0.13]">Open Team →</Link>
                  <button type="button" onClick={() => void saveWorkspaceSettings()} className="h-8 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
                    Save Workspace Policy
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 3. CREATIVE ENVIRONMENT */}
          {tab === "creative" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={`space-y-1.5 ${highlightedControl === "previewQuality" ? "ring-1 ring-[#ff3746]/45 rounded p-1" : ""}`}>
                  <span className="flex items-center justify-between text-[12px] text-[#a1a1aa]">Preview Quality <ScopeTag scope="personal" /></span>
                  <select value={prefs.previewQuality} onChange={e => patchPrefs({ previewQuality: e.target.value as PlatformPreferences["previewQuality"] })} className={fieldCls}>
                    <option value="quarter">Quarter (Fastest scrubbing)</option>
                    <option value="half">Half (Balanced)</option>
                    <option value="full">Full (Maximum sharpness)</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Default Layout Grid Columns</span>
                  <select value={prefs.defaultGridColumns} onChange={e => patchPrefs({ defaultGridColumns: Number(e.target.value) as PlatformPreferences["defaultGridColumns"] })} className={fieldCls}>
                    <option value={4}>4 columns</option>
                    <option value={8}>8 columns</option>
                    <option value={12}>12 columns (Broadcast standard)</option>
                  </select>
                </label>
              </div>
              {([
                ["proxyPreviewEnabled", "Use lightweight proxy previews during timeline playback"],
                ["timelineSnapEnabled", "Snap clips and graphics to playhead and markers"],
                ["showSafeGuides", "Display title-safe and action-safe guides in monitors"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                  <span>{label}</span>
                  <input type="checkbox" checked={prefs[key]} onChange={e => patchPrefs({ [key]: e.target.checked })} className="accent-[#d11a2a]" />
                </label>
              ))}
              <div className="flex justify-end border-t border-white/[0.09] pt-4">
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
                  Save Environment Settings
                </button>
              </div>
            </section>
          )}

          {/* 4. PRODUCTION & EXPORT + SETTINGS PROFILES */}
          {tab === "production" && (
            <div className="space-y-4">
              <section className="space-y-5 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] pb-3">
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Production & Export Defaults</h3>
                    <p className="text-[11.5px] text-[#71717a]">Auto-save interval is actively consumed by the Video Editor.</p>
                  </div>
                  <button type="button" onClick={resetProductionDefaults} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[11.5px] text-[#a1a1aa] hover:text-white cursor-pointer">
                    <RotateCcw className="h-3.5 w-3.5" /> Reset defaults
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Default Resolution</span>
                    <select value={prefs.defaultResolution} onChange={e => patchPrefs({ defaultResolution: e.target.value as PlatformPreferences["defaultResolution"] })} className={fieldCls}>
                      <option value="1080p">1080p Full HD</option>
                      <option value="1440p">1440p QHD</option>
                      <option value="4k">4K UHD</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Frame Rate</span>
                    <select value={prefs.defaultFps} onChange={e => patchPrefs({ defaultFps: Number(e.target.value) as PlatformPreferences["defaultFps"] })} className={fieldCls}>
                      <option value={24}>24 fps (Cinema)</option>
                      <option value={30}>30 fps (Standard)</option>
                      <option value={60}>60 fps (Broadcast)</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Aspect Ratio</span>
                    <select value={prefs.defaultAspect} onChange={e => patchPrefs({ defaultAspect: e.target.value as PlatformPreferences["defaultAspect"] })} className={fieldCls}>
                      <option value="16:9">16:9 Landscape</option>
                      <option value="9:16">9:16 Vertical</option>
                      <option value="4:5">4:5 Social Feed</option>
                      <option value="1:1">1:1 Square</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Video Codec</span>
                    <select value={prefs.exportCodec} onChange={e => patchPrefs({ exportCodec: e.target.value as PlatformPreferences["exportCodec"] })} className={fieldCls}>
                      <option value="h264">H.264 (Universal MP4)</option>
                      <option value="h265">H.265 / HEVC</option>
                      <option value="prores_proxy">ProRes Proxy</option>
                      <option value="webm_vp9">WebM VP9</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Target Bitrate (Mbps)</span>
                    <input type="number" min={2} max={200} value={prefs.exportBitrateMbps} onChange={e => patchPrefs({ exportBitrateMbps: Number(e.target.value) })} className={fieldCls} />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Render Quality</span>
                    <select value={prefs.renderQuality} onChange={e => patchPrefs({ renderQuality: e.target.value as PlatformPreferences["renderQuality"] })} className={fieldCls}>
                      <option value="draft">Draft (Fast review)</option>
                      <option value="balanced">Balanced</option>
                      <option value="master">Master (Highest quality)</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Audio Sample Rate</span>
                    <select value={prefs.defaultSampleRate} onChange={e => patchPrefs({ defaultSampleRate: Number(e.target.value) as PlatformPreferences["defaultSampleRate"] })} className={fieldCls}>
                      <option value={44100}>44.1 kHz (Music)</option>
                      <option value={48000}>48 kHz (Broadcast)</option>
                      <option value={96000}>96 kHz (Hi-Res)</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Audio Export Format</span>
                    <select value={prefs.audioFormat} onChange={e => patchPrefs({ audioFormat: e.target.value as PlatformPreferences["audioFormat"] })} className={fieldCls}>
                      <option value="aac">AAC (Compressed)</option>
                      <option value="wav_24">WAV 24-bit (Uncompressed)</option>
                      <option value="flac">FLAC (Lossless)</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[12px] text-[#a1a1aa]">Auto-Save Interval (sec)</span>
                    <input type="number" min={5} max={120} value={prefs.autosaveSeconds} onChange={e => patchPrefs({ autosaveSeconds: Number(e.target.value) })} className={fieldCls} />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Export Naming Template</span>
                  <input value={prefs.exportNamingTemplate} onChange={e => patchPrefs({ exportNamingTemplate: e.target.value })} className={`${fieldCls} font-mono text-[12px]`} />
                  <span className="block font-mono text-[11px] text-[#71717a]">
                    Preview: {formatExportFilenamePreview(prefs.exportNamingTemplate, "Episode 04", prefs.defaultResolution, prefs.defaultFps)}.mp4
                  </span>
                </label>

                <div className="flex justify-end border-t border-white/[0.09] pt-4">
                  <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">
                    Save Production Defaults
                  </button>
                </div>
              </section>

              {/* Reusable Settings Profiles */}
              <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] pb-3">
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Reusable Settings Profiles</h3>
                    <p className="text-[11.5px] text-[#71717a]">Save, apply, export or import versioned preference configurations.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input ref={importProfileRef} type="file" accept="application/json" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void handleImportProfile(f); }} />
                    <button type="button" onClick={() => importProfileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[11.5px] text-[#f5f5f7] hover:border-white/[0.13] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" /> Import JSON
                    </button>
                    <button type="button" onClick={() => exportProfileJson("drix-current-settings", prefs)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[11.5px] text-[#f5f5f7] hover:border-white/[0.13] cursor-pointer">
                      <Download className="h-3.5 w-3.5" /> Export Current
                    </button>
                  </div>
                </div>
                {profileMigrationPending && (
                  <p className="text-[11.5px] text-[#ffd60a]">Saved cloud profiles are temporarily unavailable. You can still export and import settings files locally.</p>
                )}
                <div className="flex gap-2">
                  <input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} placeholder="Profile name (e.g. Broadcast 4K60)" className={fieldCls} />
                  <button type="button" disabled={profileMigrationPending || !newProfileName.trim()} onClick={() => void createProfile()} className="h-9 shrink-0 rounded-md bg-[rgba(18,18,24,0.58)] border border-white/[0.11] px-4 text-[12px] text-white hover:bg-[rgba(255,255,255,0.07)] disabled:opacity-40 cursor-pointer">
                    Save Profile
                  </button>
                </div>
                {profiles.length > 0 && (
                  <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
                    {profiles.map(p => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                        <div>
                          <div className="text-[12.5px] font-medium text-[#f5f5f7]">{p.name} <span className="font-mono text-[10px] text-[#71717a]">v{p.version}</span></div>
                          <div className="font-mono text-[10.5px] text-[#71717a]">{p.preferences.defaultResolution} · {p.preferences.defaultFps}fps · {p.preferences.exportCodec}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => { setPrefs(p.preferences); setPrefsStatus(`Loaded "${p.name}". Click Save Changes to apply.`); }} className="text-[11.5px] text-[#f5f5f7] hover:underline cursor-pointer">Apply</button>
                          <button type="button" onClick={() => void createProfile(`${p.name} Copy`, p.preferences)} className="inline-flex items-center gap-1 text-[11.5px] text-[#a1a1aa] hover:text-white cursor-pointer"><Copy className="h-3 w-3" /> Duplicate</button>
                          <button type="button" onClick={() => exportProfileJson(p.name, p.preferences)} className="text-[11.5px] text-[#a1a1aa] hover:text-white cursor-pointer">Export</button>
                          <button type="button" onClick={() => void deleteProfile(p.id)} className="text-[11.5px] text-[#ff453a] hover:text-[#ff453a] cursor-pointer">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 5. BRAND & CREATIVE STANDARDS */}
          {tab === "brand" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              {([
                ["enforceBrandTokens", "Warn when creative assets diverge from approved brand colour tokens"],
                ["requireLogoClearspace", "Enforce logo clearspace guides inside Graphics & Brand studios"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                  <span>{label}</span>
                  <input type="checkbox" checked={prefs[key]} onChange={e => patchPrefs({ [key]: e.target.checked })} className="accent-[#d11a2a]" />
                </label>
              ))}
              <label className="block max-w-sm space-y-1.5">
                <span className="text-[12px] text-[#a1a1aa]">Default Caption Styling</span>
                <select value={prefs.defaultCaptionStyle} onChange={e => patchPrefs({ defaultCaptionStyle: e.target.value as PlatformPreferences["defaultCaptionStyle"] })} className={fieldCls}>
                  <option value="minimal">Minimal Subtitle</option>
                  <option value="broadcast">Broadcast Lower-Third</option>
                  <option value="bold">Bold Vertical Kinetic</option>
                </select>
              </label>
              <div className="flex items-center justify-between border-t border-white/[0.09] pt-4">
                <Link href="/brand" className="text-[12px] text-[#a1a1aa] hover:text-white">Open Brand Library →</Link>
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Standards</button>
              </div>
            </section>
          )}

          {/* 6. STORAGE & MEDIA */}
          {tab === "storage" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Media Upload Naming</span>
                  <select value={prefs.mediaUploadNaming} onChange={e => patchPrefs({ mediaUploadNaming: e.target.value as PlatformPreferences["mediaUploadNaming"] })} className={fieldCls}>
                    <option value="preserve">Preserve original filename</option>
                    <option value="normalized">Normalize spaces & symbols</option>
                    <option value="dated">Prefix ISO upload date</option>
                  </select>
                </label>
                <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3">
                  <div className="text-[11px] uppercase tracking-wide text-[#71717a]">Plan Storage Allowance</div>
                  <div className="mt-1 font-mono text-[18px] font-semibold text-[#f5f5f7]">{formatBytes(planSummary.storageBytes)}</div>
                </div>
              </div>
              <label className="flex items-center justify-between rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                <span>Prepare proxy preferences for large uploads</span>
                <input type="checkbox" checked={prefs.autoGenerateProxies} onChange={e => patchPrefs({ autoGenerateProxies: e.target.checked })} className="accent-[#d11a2a]" />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                <div>
                  <div className="text-[13px] font-medium text-[#f5f5f7]">Reset Local Studio Cache</div>
                  <div className="text-[11.5px] text-[#71717a]">Clears DAW session cache and local custom presets without affecting cloud projects.</div>
                </div>
                <button type="button" onClick={handleClearLocalCache} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-3 text-[12px] text-[#f5f5f7] hover:border-white/[0.13] cursor-pointer">
                  <Trash2 className="h-3.5 w-3.5" /> Clear Cache
                </button>
              </div>
              <div className="flex justify-end border-t border-white/[0.09] pt-4">
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Storage Preferences</button>
              </div>
            </section>
          )}

          {/* 7. CONNECTED SERVICES */}
          {tab === "integrations" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] text-[#a1a1aa]">OAuth tokens are encrypted server-side and never sent to your browser.</p>
                <Link href="/publishing" className="inline-flex h-8 items-center rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7] hover:border-white/[0.13]">Manage in Publishing →</Link>
              </div>
              {loadingConnections ? (
                <p className="py-6 text-[12.5px] text-[#71717a]">Checking connected accounts…</p>
              ) : connections.length === 0 ? (
                <div className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5 text-[12.5px] text-[#a1a1aa]">
                  No external publishing accounts connected yet. Open Publishing & Delivery to connect YouTube or other supported providers.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
                  {connections.map((conn, idx) => (
                    <div key={`${conn.platform}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <div className="text-[13px] font-medium capitalize text-[#f5f5f7]">{conn.platform}</div>
                        <div className="text-[11.5px] text-[#71717a]">{conn.accountName} · {conn.authMethod}</div>
                      </div>
                      <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${conn.liveReady ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]" : "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"}`}>
                        {conn.liveReady ? "Connected" : "Reconnect required"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 8. PUBLISHING & DELIVERY */}
          {tab === "publishing" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Default Visibility</span>
                  <select value={prefs.defaultPublishVisibility} onChange={e => patchPrefs({ defaultPublishVisibility: e.target.value as PlatformPreferences["defaultPublishVisibility"] })} className={fieldCls}>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="public">Public</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Delivery Link Expiry</span>
                  <select value={prefs.defaultLinkExpiryDays} onChange={e => patchPrefs({ defaultLinkExpiryDays: Number(e.target.value) as PlatformPreferences["defaultLinkExpiryDays"] })} className={fieldCls}>
                    <option value={7}>7 days</option>
                    <option value={14}>14 days</option>
                    <option value={30}>30 days</option>
                    <option value={90}>90 days</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Scheduler Time Zone</span>
                  <select value={prefs.defaultScheduleTimezone} onChange={e => patchPrefs({ defaultScheduleTimezone: e.target.value })} className={fieldCls}>
                    <option value="Africa/Johannesburg">Africa / Johannesburg (SAST)</option>
                    <option value="UTC">UTC</option>
                    <option value="Europe/London">Europe / London</option>
                    <option value="America/New_York">America / New York</option>
                    <option value="America/Los_Angeles">America / Los Angeles</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center justify-between border-t border-white/[0.09] pt-4">
                <Link href="/delivery" className="text-[12px] text-[#a1a1aa] hover:text-white">Open Delivery Centre →</Link>
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Publishing Defaults</button>
              </div>
            </section>
          )}

          {/* 9. NOTIFICATIONS */}
          {tab === "notifications" && (
            <section className="space-y-3 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              {([
                ["notifyRenderDone", "Cloud export completion & failure alerts"],
                ["notifyTeamComments", "Team review notes & timestamped comments"],
                ["notifyApprovalRequests", "Production, creative & publishing approval requests"],
                ["notifyPublishFailures", "Scheduled publication & upload failure alerts"],
                ["notifyStorageWarnings", "Storage & monthly meter threshold warnings"],
                ["notifySecurityEvents", "Sign-in, MFA and role permission change alerts"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                  <span>{label}</span>
                  <input type="checkbox" checked={prefs[key]} onChange={e => patchPrefs({ [key]: e.target.checked })} className="accent-[#d11a2a]" />
                </label>
              ))}
              <div className="flex justify-end border-t border-white/[0.09] pt-4">
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Alert Rules</button>
              </div>
            </section>
          )}

          {/* 10. SECURITY & PRIVACY (Preserved MFA, Password, Global Sign-Out) */}
          {tab === "security" && (
            <div className="space-y-4">
              <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Connected Sign-In Methods</h3>
                <p className="mt-1 text-[12px] text-[#71717a]">Authentication providers linked to <strong className="text-[#f5f5f7]">{email}</strong>.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["email", "google", "azure"].map(p => {
                    const active = providers.includes(p);
                    return (
                      <div key={p} className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12px] ${active ? "border-white/[0.11] bg-[rgba(18,18,24,0.58)] text-white" : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#71717a]"}`}>
                        <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-400" : "bg-white/[0.06]"}`} />
                        {p === "azure" ? "Microsoft" : p === "google" ? "Google" : "Email & Password"}
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <div className="flex items-center gap-2"><Smartphone className="h-4 w-4 text-[#f5f5f7]" /><h3 className="text-[14px] font-semibold text-[#f5f5f7]">Authenticator Multi-Factor Authentication</h3></div>
                <p className="text-[12px] text-[#71717a]">Require a time-based code from an authenticator app before accessing authenticated studios.</p>
                <div className="flex items-center gap-2 text-[12px]"><span className={`h-2 w-2 rounded-full ${mfaEnabled ? "bg-emerald-400" : "bg-white/[0.11]"}`} /><span className="text-[#f5f5f7]">{mfaEnabled ? "Authenticator enabled" : "Authenticator not enabled"}</span></div>
                {mfaQr && (
                  <div className="flex flex-wrap items-start gap-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <img src={mfaQr} alt="Authenticator enrollment QR code" className="h-40 w-40 bg-white p-2" />
                    <div className="min-w-[210px] flex-1 space-y-2">
                      <p className="text-xs text-[#a1a1aa]">Scan this code, then enter the 6-digit verification code.</p>
                      <input value={mfaCode} onChange={e => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className={`${fieldCls} font-mono tracking-[0.25em]`} />
                      <button type="button" disabled={mfaBusy} onClick={() => void handleMfaVerify()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-xs font-medium text-white disabled:opacity-50 cursor-pointer">{mfaBusy ? "Verifying…" : "Verify & Enable"}</button>
                    </div>
                  </div>
                )}
                {mfaError && <p role="alert" className="text-xs text-[#ff453a]">{mfaError}</p>}
                {mfaMessage && <p role="status" className="text-xs text-[#30d158]">{mfaMessage}</p>}
                {!mfaQr && (
                  <div>
                    {!mfaEnabled ? (
                      <button type="button" disabled={mfaBusy} onClick={() => void handleMfaEnroll()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-xs font-medium text-white hover:bg-[#d11a2a] disabled:opacity-50 cursor-pointer">{mfaBusy ? "Preparing…" : "Set Up Authenticator"}</button>
                    ) : (
                      <button type="button" disabled={mfaBusy} onClick={() => void handleMfaDisable()} className="h-9 rounded-md border border-[#ff3746]/50 px-4 text-xs text-[#ff453a] disabled:opacity-50 cursor-pointer">Remove Authenticator</button>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#f5f5f7]"><KeyRound className="h-4 w-4" /> Change Password</div>
                <form action={changeAccountPassword} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">New Password (min 8 chars)</span><input type="password" name="new_password" required minLength={8} className={fieldCls} /></label>
                  <label className="space-y-1.5"><span className="text-[12px] text-[#a1a1aa]">Confirm New Password</span><input type="password" name="confirm_password" required minLength={8} className={fieldCls} /></label>
                  <div className="sm:col-span-2 flex justify-end pt-1">
                    <button type="submit" className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Update Password</button>
                  </div>
                </form>
              </section>

              <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5">
                <div>
                  <h3 className="text-[13.5px] font-semibold text-[#f5f5f7]">Active Sessions</h3>
                  <p className="text-[12px] text-[#a1a1aa]">Sign out of DRIX STUDIO across all browsers and desktop installations.</p>
                </div>
                <form action={signOutAllSessions} onSubmit={()=>clearEditorMediaCache()}>
                  <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/[0.13] bg-[rgba(209,26,42,0.16)] px-4 text-[12px] font-medium text-[#ff453a] hover:bg-[rgba(209,26,42,0.16)] cursor-pointer">
                    <LogOut className="h-3.5 w-3.5" /> Sign Out Everywhere
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* 11. ACCESSIBILITY & INTERFACE */}
          {tab === "accessibility" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="flex items-center justify-between text-[12px] text-[#a1a1aa]">Interface Density <ScopeTag scope="device" /></span>
                  <select value={prefs.uiScale} onChange={e => patchPrefs({ uiScale: e.target.value as PlatformPreferences["uiScale"] })} className={fieldCls}>
                    <option value="compact">Compact</option>
                    <option value="default">Standard</option>
                    <option value="comfortable">Comfortable</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[12px] text-[#a1a1aa]">Focus Ring Style</span>
                  <select value={prefs.focusRingStyle} onChange={e => patchPrefs({ focusRingStyle: e.target.value as PlatformPreferences["focusRingStyle"] })} className={fieldCls}>
                    <option value="standard">Standard hairline</option>
                    <option value="prominent">Prominent high-visibility</option>
                  </select>
                </label>
              </div>
              {([
                ["reducedMotion", "Reduce interface motion and transitions"],
                ["highContrastBorders", "Use higher-contrast panel borders"],
                ["showKeyboardHints", "Display keyboard shortcut hints across studios"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-4 py-3 text-[12.5px] text-[#f5f5f7]">
                  <span>{label}</span>
                  <input type="checkbox" checked={prefs[key]} onChange={e => patchPrefs({ [key]: e.target.checked })} className="accent-[#d11a2a]" />
                </label>
              ))}
              <div className="flex justify-end border-t border-white/[0.09] pt-4">
                <button type="button" onClick={() => void savePreferences()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12.5px] font-medium text-white hover:bg-[#d11a2a] cursor-pointer">Save Accessibility Settings</button>
              </div>
            </section>
          )}

          {/* 12. DATA, BACKUP & ACCOUNT CONTROL */}
          {tab === "data" && (
            <div className="space-y-4">
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Portable Account Data Export</h3>
                  <p className="mt-1 text-[12px] text-[#71717a]">Download a real JSON snapshot of your profile, settings, saved profiles, project list and usage count.</p>
                </div>
                <a href="/api/settings/export" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/[0.11] bg-[rgba(18,18,24,0.58)] px-4 text-[12px] font-medium text-[#f5f5f7] hover:border-white/[0.13]">
                  <Download className="h-3.5 w-3.5" /> Download JSON Export
                </a>
              </section>

              <section className="rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Backup & Retention Status</h3>
                <p className="mt-1 text-[12px] text-[#71717a]">Automated backups and retention schedules are managed centrally and cannot be triggered from the browser.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  {[
                    { href: "/legal/terms", title: "Terms & Conditions" },
                    { href: "/legal/privacy", title: "Privacy Policy" },
                    { href: "/legal/cookies", title: "Cookie Policy" },
                    { href: "/legal/policies", title: "Platform Policies" },
                  ].map(item => (
                    <Link key={item.href} href={item.href} className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3.5 py-3 text-[12px] font-medium text-[#f5f5f7] hover:border-white/[0.11]">
                      {item.title} →
                    </Link>
                  ))}
                </div>
              </section>

              <section className="space-y-3 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
                <h3 className="text-[14px] font-semibold text-[#f5f5f7]">Account Closure Request</h3>
                <p className="text-[12px] text-[#a1a1aa]">Account deletion is permanent and removes access to your workspace. Automated self-service purging is gated behind administrator review to prevent accidental loss of shared team projects.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input value={confirmDeleteText} onChange={e => setConfirmDeleteText(e.target.value)} placeholder='Type "CLOSE ACCOUNT" to unlock' className="h-9 max-w-[260px] rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 text-[12px] text-[#f5f5f7]" />
                  <button type="button" disabled={confirmDeleteText !== "CLOSE ACCOUNT"} onClick={() => setClosureRequested(true)} className="h-9 rounded-md border border-white/[0.13] bg-[rgba(209,26,42,0.16)] px-4 text-[12px] font-medium text-[#ff453a] disabled:opacity-40 cursor-pointer">
                    Record Closure Request
                  </button>
                </div>
                {closureRequested && <p className="text-[12px] text-[#ff453a]">Before closing, download your JSON export above and contact your workspace owner or support with account email <strong>{email}</strong>.</p>}
              </section>
            </div>
          )}

          {/* 13. SUBSCRIPTION & USAGE */}
          {tab === "subscription" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[10.5px] uppercase text-[#71717a]">Active Plan</div><div className="mt-1.5 text-[18px] font-semibold text-white">{planSummary.tierName}</div><div className="font-mono text-[11px] text-[#71717a]">${planSummary.monthlyUsd}/mo list</div></div>
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[10.5px] uppercase text-[#71717a]">Projects</div><div className="mt-1.5 font-mono text-[18px] font-semibold text-white">{planSummary.projectCount} / {planSummary.maxProjects ?? "∞"}</div></div>
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[10.5px] uppercase text-[#71717a]">Storage Quota</div><div className="mt-1.5 font-mono text-[18px] font-semibold text-white">{formatBytes(planSummary.storageBytes)}</div><div className="font-mono text-[11px] text-[#71717a]">Max {planSummary.maxExportResolution.toUpperCase()}</div></div>
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4"><div className="text-[10.5px] uppercase text-[#71717a]">Team Seats</div><div className="mt-1.5 font-mono text-[18px] font-semibold text-white">{planSummary.teamSeats}</div></div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.09] pt-4">
                <Link href="/billing" className="inline-flex h-9 items-center rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a]">Open Billing & Usage →</Link>
                <Link href="/team" className="inline-flex h-9 items-center rounded-md border border-white/[0.09] px-4 text-[12px] text-[#f5f5f7] hover:border-white/[0.13]">Manage Team Seats →</Link>
              </div>
            </section>
          )}

          {/* 14. SYSTEM & DIAGNOSTICS */}
          {tab === "diagnostics" && (
            <section className="space-y-4 rounded-md border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12px] text-[#a1a1aa]">
                  {diagnostics ? `Version ${diagnostics.appVersion} · ${diagnostics.runtime} · Checked ${new Date(diagnostics.checkedAt).toLocaleTimeString()}` : "Run checks to inspect verified system readiness."}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void refreshDiagnostics()} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7] cursor-pointer">
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingDiag ? "animate-spin" : ""}`} /> Re-run Checks
                  </button>
                  <button type="button" disabled={!diagnostics} onClick={downloadDiagnostics} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.09] px-3 text-[12px] text-[#f5f5f7] disabled:opacity-40 cursor-pointer">
                    <Download className="h-3.5 w-3.5" /> Export Report
                  </button>
                </div>
              </div>
              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.09]">
                {(diagnostics?.checks ?? []).map(check => (
                  <div key={check.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <div className="text-[13px] font-medium text-[#f5f5f7]">{check.label}</div>
                      <div className="text-[11.5px] text-[#71717a]">{check.detail}</div>
                    </div>
                    <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                      check.status === "healthy" ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]"
                        : check.status === "error" ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                        : check.status === "warning" ? "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#ffd60a]"
                        : "border-white/[0.09] bg-[rgba(18,18,24,0.58)] text-[#a1a1aa]"
                    }`}>
                      {check.status}
                    </span>
                  </div>
                ))}
                {!diagnostics && loadingDiag && <p className="p-4 text-[12px] text-[#71717a]">Verifying platform services…</p>}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
