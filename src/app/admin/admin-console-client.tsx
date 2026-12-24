"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Clock3,
  Flag,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  RefreshCw,
  ScrollText,
  Send,
  Shield,
  Users,
} from "lucide-react";
import {
  CAMPAIGN_TYPES,
  PLATFORM_ROLE_LABELS,
  type CampaignStatus,
  type CampaignType,
  type PlatformAdminRole,
} from "@/lib/platform-admin-types";
import { ADMIN_CAMPAIGN_TEMPLATES, type AdminCampaignTemplate } from "@/lib/admin-campaign-templates";

type AdminSection =
  | "overview"
  | "campaigns"
  | "announcements"
  | "notifications"
  | "users"
  | "flags"
  | "feedback"
  | "analytics"
  | "security"
  | "audit";

type OverviewPayload = {
  totals: {
    users: number;
    activePaidSubs: number;
    activeCampaigns: number;
    activeTrials: number;
    pendingNotifications: number;
    failedNotifications: number;
  };
  campaigns: Array<{
    id: string;
    name: string;
    campaign_type: string;
    status: CampaignStatus;
    headline: string;
    body: string;
    trial_plan_tier: string | null;
    trial_duration_days: number;
    activation_count: number;
    renewal_disclosure: string;
    created_at: string;
  }>;
  analytics: Array<{
    campaignId: string;
    name: string;
    status: string;
    funnel: {
      eligible: number;
      sent: number;
      delivered: number;
      failed: number;
      viewed: number;
      activated: number;
      converted: number;
      conversionRatePct: number | null;
    };
  }>;
  flags: Array<{ key: string; label: string; description: string; enabled: boolean; rollout_pct: number; min_plan_tier: string | null }>;
  reviews: Array<{ id: string; decision: string; reviewer_name: string; project_version: number; created_at: string }>;
  securityEvents: Array<{ id: number; event_type: string; severity: string; summary: string; created_at: string }>;
  auditEvents: Array<{ id: number; actor_role: string; action: string; target_resource: string; outcome: string; created_at: string }>;
};

type AdminUserRow = {
  id: string;
  displayName: string;
  accountStatus: string;
  planTier: string;
  subscriptionStatus: string;
  activeTrial: { plan_tier: string; expires_at: string } | null;
};

const NAV: ReadonlyArray<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Admin Overview", icon: LayoutDashboard },
  { id: "campaigns", label: "Campaign Management", icon: Megaphone },
  { id: "announcements", label: "Announcements", icon: Send },
  { id: "notifications", label: "Notification Centre", icon: Bell },
  { id: "users", label: "User Management", icon: Users },
  { id: "flags", label: "Feature Controls", icon: Flag },
  { id: "feedback", label: "Feedback & Reviews", icon: MessageSquare },
  { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
  { id: "security", label: "Security Centre", icon: Shield },
  { id: "audit", label: "Admin Audit Log", icon: ScrollText },
];

type AdminDiagnostics = {
  checkedAt: string;
  runtime: string;
  dbLatencyMs: number;
  checks: Array<{ id: string; label: string; status: string; detail: string }>;
};

export function AdminConsoleClient({
  adminEmail,
  adminRole,
}: {
  adminEmail: string;
  adminRole: PlatformAdminRole;
}) {
  const [section, setSection] = useState<AdminSection>("overview");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [diagnostics, setDiagnostics] = useState<AdminDiagnostics | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Campaign creation form
  const [cName, setCName] = useState("");
  const [cType, setCType] = useState<CampaignType>("trial_7d");
  const [cHeadline, setCHeadline] = useState("");
  const [cBody, setCBody] = useState("");
  const [cTier, setCTier] = useState("professional");
  const [cDays, setCDays] = useState(7);
  const [cAllowRepeat, setCAllowRepeat] = useState(false);
  const [cAudience, setCAudience] = useState("all_free");
  const [cCtaLabel, setCCtaLabel] = useState("Activate Trial");
  const [cCtaHref, setCCtaHref] = useState("/billing");
  const [cDisclosure, setCDisclosure] = useState("No automatic charge occurs when this trial ends.");

  function applyTemplate(tpl: AdminCampaignTemplate) {
    setCName(tpl.name);
    setCType(tpl.campaign_type);
    setCHeadline(tpl.headline);
    setCBody(tpl.body);
    setCAudience(tpl.target_audience);
    setCTier(tpl.trial_plan_tier ?? "professional");
    setCDays(tpl.trial_duration_days);
    setCCtaLabel(tpl.cta_label);
    setCCtaHref(tpl.cta_href);
    setCDisclosure(tpl.renewal_disclosure);
    setStatusMsg(`Loaded template "${tpl.label}". Review and click Publish Immediately.`);
  }

  // Feature flag form
  const [fKey, setFKey] = useState("");
  const [fLabel, setFLabel] = useState("");
  const [fEnabled, setFEnabled] = useState(true);
  const [fRollout, setFRollout] = useState(100);

  const loadOverview = useCallback(async () => {
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load platform overview.");
      setData(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load admin console.");
    }
  }, []);

  const loadUsers = useCallback(async (q = "") => {
    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setUsers(json.users ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadDiagnostics = useCallback(async () => {
    setDiagLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/diagnostics", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load internal diagnostics.");
      setDiagnostics(json as AdminDiagnostics);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load internal diagnostics.");
    } finally {
      setDiagLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (section === "users") void loadUsers(userQuery);
  }, [section, userQuery, loadUsers]);

  async function createCampaign(e: React.FormEvent, publishNow = false) {
    e.preventDefault();
    if (publishNow && !window.confirm("Publish this live across the entire platform and notify eligible users right now?")) return;
    setBusy(true); setStatusMsg(""); setErrorMsg("");
    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cName,
          campaign_type: cType,
          headline: cHeadline,
          body: cBody,
          target_audience: cAudience,
          trial_plan_tier: cType === "trial_7d" || cType === "trial_custom" ? cTier : null,
          trial_duration_days: cType === "trial_7d" ? 7 : cDays,
          allow_repeat_activation: cAllowRepeat,
          cta_label: cCtaLabel,
          cta_href: cCtaHref,
          renewal_disclosure: cDisclosure,
          publishNow,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create campaign.");
      setCName(""); setCHeadline(""); setCBody("");
      setStatusMsg(
        publishNow
          ? `Published "${json.campaign.name}" live · ${json.delivered ?? 0} notification(s) delivered immediately.`
          : `Draft campaign "${json.campaign.name}" created.`
      );
      void loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Campaign creation failed.");
    } finally { setBusy(false); }
  }

  async function setCampaignStatus(id: string, status: CampaignStatus) {
    if (status === "active" && !window.confirm("Publish this campaign and enqueue notifications for eligible users?")) return;
    setBusy(true); setStatusMsg(""); setErrorMsg("");
    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update campaign.");
      setStatusMsg(
        `Campaign moved to "${status}"` +
          (json.endedTrials
            ? ` · ${json.endedTrials} active trial(s) ended & notified.`
            : json.delivered
              ? ` · ${json.delivered} notification(s) delivered immediately.`
              : json.enqueued
                ? ` · ${json.enqueued} notification(s) queued.`
                : ".")
      );
      void loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update failed.");
    } finally { setBusy(false); }
  }

  async function dispatchOutbox() {
    setBusy(true); setStatusMsg(""); setErrorMsg("");
    try {
      const res = await fetch("/api/admin/notifications/dispatch", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Dispatch failed.");
      setStatusMsg(`Outbox drained: ${json.delivered} delivered, ${json.failed} failed.`);
      void loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Dispatch failed.");
    } finally { setBusy(false); }
  }

  async function runTrialExpirySweep() {
    setBusy(true); setStatusMsg(""); setErrorMsg("");
    try {
      const res = await fetch("/api/admin/trials/expire", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Sweep failed.");
      setStatusMsg(
        `Trial cleanup complete: ${json.expired ?? 0} expired, ${json.revokedOrphaned ?? 0} stuck ended-campaign trial(s) revoked & notified.`
      );
      void loadUsers(userQuery);
      void loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sweep failed.");
    } finally { setBusy(false); }
  }

  async function revokeUserTrial(userId: string, displayName: string) {
    if (!window.confirm(`End the active trial for "${displayName}" immediately and return them to Starter?`)) return;
    setBusy(true); setStatusMsg(""); setErrorMsg("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "revoke_trial", reason: "Ended by platform administrator" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not end trial.");
      setStatusMsg(`Ended ${json.revokedCount ?? 0} active trial(s) for ${displayName} & notified user.`);
      void loadUsers(userQuery);
      void loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not end trial.");
    } finally { setBusy(false); }
  }

  async function toggleUserStatus(userId: string, action: "suspend" | "restore") {
    if (action === "suspend" && !window.confirm("Suspend this user account?")) return;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, reason: action === "suspend" ? "Administrative suspension" : "Restored" }),
    });
    const json = await res.json();
    if (res.ok) {
      setStatusMsg(`Account ${action}d.`);
      void loadUsers(userQuery);
      void loadOverview();
    } else {
      setErrorMsg(json.error || "Account update failed.");
    }
  }

  async function saveFlag(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/flags", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fKey, label: fLabel, enabled: fEnabled, rollout_pct: fRollout }),
    });
    const json = await res.json();
    if (res.ok) {
      setFKey(""); setFLabel("");
      setStatusMsg(`Feature flag "${json.flag.key}" saved.`);
      void loadOverview();
    } else {
      setErrorMsg(json.error || "Could not save flag.");
    }
  }

  const fieldCls = "h-9 w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 text-[12.5px] text-white";

  return (
    <div className="min-h-screen bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-6 py-3.5">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-[#ff453a]" />
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight">DRIX STUDIO · Platform Administration</h1>
            <p className="font-mono text-[10.5px] text-[#71717a]">{adminEmail} · {PLATFORM_ROLE_LABELS[adminRole]} · MFA AAL2 Verified</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void loadOverview()} className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.08] px-3 text-[12px] text-[#f5f5f7] cursor-pointer"><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
          <Link href="/" className="inline-flex h-8 items-center rounded border border-white/[0.08] px-3 text-[12px] text-[#f5f5f7] hover:text-white">Exit to Studio</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1520px] grid-cols-1 gap-5 p-5 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-0.5 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-2 h-fit">
          {NAV.map(item => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[12.5px] cursor-pointer ${active ? "bg-[rgba(18,18,24,0.58)] font-medium text-white" : "text-[#a1a1aa] hover:bg-[rgba(8,8,12,0.68)] hover:text-white"}`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-[#ff453a]" : "text-[#71717a]"}`} />
                {item.label}
              </button>
            );
          })}
        </aside>

        <main className="min-w-0 space-y-4">
          {errorMsg && <div role="alert" className="rounded-md border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[12px] text-[#ff453a]">{errorMsg}</div>}
          {statusMsg && <div role="status" className="rounded-md border border-[#30d158]/35 bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[12px] text-[#30d158]">{statusMsg}</div>}

          {/* 1. OVERVIEW */}
          {section === "overview" && data && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Registered Accounts", data.totals.users],
                ["Active Paid Subscriptions", data.totals.activePaidSubs],
                ["Active Campaigns", data.totals.activeCampaigns],
                ["Active Free Trials", data.totals.activeTrials],
                ["Pending Outbox Notifications", data.totals.pendingNotifications],
                ["Failed Deliveries", data.totals.failedNotifications],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
                  <div className="text-[11.5px] text-[#71717a]">{label}</div>
                  <div className="mt-1.5 font-mono text-[24px] font-semibold text-white">{val}</div>
                </div>
              ))}
            </div>
          )}

          {/* 2 & 3. CAMPAIGNS & ANNOUNCEMENTS */}
          {(section === "campaigns" || section === "announcements") && (
            <div className="space-y-4">
              {/* Ready-to-use Template Library */}
              <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-semibold text-white">One-Click Templates</h2>
                    <p className="text-[11.5px] text-[#71717a]">Pick a ready-made free trial, discount, release or maintenance notice — edit anything or publish right away.</p>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {ADMIN_CAMPAIGN_TEMPLATES.map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 text-left transition-colors hover:border-[#ff3746]/45 hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-white">{tpl.label}</span>
                        <span className="rounded bg-[rgba(18,18,24,0.58)] px-1.5 py-0.5 text-[9.5px] uppercase text-[#a1a1aa]">{tpl.category}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#a1a1aa]">{tpl.summary}</p>
                    </button>
                  ))}
                </div>
              </section>

              <form onSubmit={e => void createCampaign(e, false)} className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
                <h2 className="text-[14px] font-semibold text-white">
                  {section === "announcements" ? "Create Announcement" : "Create Campaign / Free Trial"}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required value={cName} onChange={e => setCName(e.target.value)} placeholder="Campaign name" className={fieldCls} />
                  <select value={cType} onChange={e => setCType(e.target.value as CampaignType)} className={fieldCls}>
                    {CAMPAIGN_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  <input required value={cHeadline} onChange={e => setCHeadline(e.target.value)} placeholder="Headline shown to users" className={fieldCls} />
                  <select value={cAudience} onChange={e => setCAudience(e.target.value)} className={fieldCls}>
                    <option value="all_free">All Free / Starter Users</option>
                    <option value="all_users">All Users</option>
                    <option value="returning_users">Returning Users</option>
                  </select>
                  <input value={cCtaLabel} onChange={e => setCCtaLabel(e.target.value)} placeholder="Button label (e.g. Activate Trial)" className={fieldCls} />
                  <input value={cCtaHref} onChange={e => setCCtaHref(e.target.value)} placeholder="Destination route (e.g. /billing)" className={fieldCls} />
                  {(cType === "trial_7d" || cType === "trial_custom") && (
                    <>
                      <select value={cTier} onChange={e => setCTier(e.target.value)} className={fieldCls}>
                        <option value="creator">Creator Tier</option>
                        <option value="professional">Professional Tier</option>
                        <option value="studio">Studio Tier</option>
                      </select>
                      <input type="number" min={1} max={30} disabled={cType === "trial_7d"} value={cType === "trial_7d" ? 7 : cDays} onChange={e => setCDays(Number(e.target.value))} className={fieldCls} />
                      <label className="sm:col-span-2 flex items-center gap-2 text-[12px] text-[#a1a1aa] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cAllowRepeat}
                          onChange={e => setCAllowRepeat(e.target.checked)}
                          className="accent-[#d11a2a]"
                        />
                        Allow users who previously had a different trial to activate this campaign
                      </label>
                    </>
                  )}
                </div>
                <textarea rows={2} value={cBody} onChange={e => setCBody(e.target.value)} placeholder="Campaign body message…" className="w-full rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-3 text-[12.5px] text-white" />
                <input value={cDisclosure} onChange={e => setCDisclosure(e.target.value)} placeholder="Renewal / payment disclosure" className={fieldCls} />
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={busy || !cName.trim() || !cHeadline.trim()} onClick={e => void createCampaign(e, true)} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer">Publish Immediately</button>
                  <button type="submit" disabled={busy} className="h-9 rounded-md border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-4 text-[12px] font-medium text-[#f5f5f7] hover:border-white/[0.11] disabled:opacity-40 cursor-pointer">Save as Draft</button>
                </div>
              </form>

              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-4 py-2.5 text-[11.5px]">
                  <span className="text-[#a1a1aa]">Sync &amp; revoke any trials left active on ended or expired campaigns.</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runTrialExpirySweep()}
                    className="h-7 rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-3 text-[11px] font-medium text-[#ff453a] hover:border-[#ff3746]/45 disabled:opacity-40 cursor-pointer"
                  >
                    End Stuck &amp; Expired Trials
                  </button>
                </div>
                {(data?.campaigns ?? []).map(c => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px]">
                    <div>
                      <div className="font-medium text-white">{c.name} <span className="ml-2 font-mono text-[10px] uppercase text-[#a1a1aa]">{c.status}</span></div>
                      <div className="text-[11px] text-[#71717a]">{c.headline} · {c.campaign_type} · {c.activation_count} activation(s)</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {c.status === "draft" && <button type="button" onClick={() => void setCampaignStatus(c.id, "active")} className="rounded bg-[#d11a2a] px-2.5 py-1 text-[11px] text-white cursor-pointer">Publish</button>}
                      {c.status === "active" && <button type="button" onClick={() => void setCampaignStatus(c.id, "paused")} className="rounded border border-white/[0.11] px-2.5 py-1 text-[11px] text-white cursor-pointer">Pause</button>}
                      {c.status === "paused" && <button type="button" onClick={() => void setCampaignStatus(c.id, "active")} className="rounded border border-white/[0.11] px-2.5 py-1 text-[11px] text-white cursor-pointer">Resume</button>}
                      {["active", "paused"].includes(c.status) && <button type="button" onClick={() => void setCampaignStatus(c.id, "completed")} className="rounded border border-white/[0.11] px-2.5 py-1 text-[11px] text-[#a1a1aa] cursor-pointer">End</button>}
                    </div>
                  </div>
                ))}
                {(data?.campaigns ?? []).length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No campaigns created yet.</p>}
              </div>
            </div>
          )}

          {/* 4. NOTIFICATION OUTBOX */}
          {section === "notifications" && data && (
            <section className="space-y-4 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-white">Transactional Outbox Delivery</h2>
                  <p className="text-[12px] text-[#71717a]">{data.totals.pendingNotifications} pending · {data.totals.failedNotifications} failed (idempotency keys prevent duplicate deliveries).</p>
                </div>
                <button type="button" disabled={busy} onClick={() => void dispatchOutbox()} className="h-9 rounded-md bg-[#d11a2a] px-4 text-[12px] font-medium text-white cursor-pointer">Dispatch Pending Outbox</button>
              </div>
            </section>
          )}

          {/* 5. USERS */}
          {section === "users" && (
            <section className="space-y-3 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <input value={userQuery} onChange={e => setUserQuery(e.target.value)} placeholder="Search display name, plan or user ID…" className={`${fieldCls} flex-1`} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runTrialExpirySweep()}
                  className="h-9 shrink-0 rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-3 text-[11.5px] font-medium text-[#ff453a] hover:border-[#ff3746]/45 disabled:opacity-40 cursor-pointer"
                >
                  End Stuck Trials
                </button>
              </div>
              <div className="divide-y divide-white/[0.08] rounded border border-white/[0.08]">
                {users.map(u => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px]">
                    <div>
                      <div className="font-medium text-white">{u.displayName} <span className="ml-2 font-mono text-[10px] uppercase text-[#a1a1aa]">{u.planTier}</span></div>
                      <div className="font-mono text-[10px] text-[#71717a]">{u.id} · {u.accountStatus}{u.activeTrial ? ` · Active trial (${u.activeTrial.plan_tier})` : ""}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {u.activeTrial && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void revokeUserTrial(u.id, u.displayName)}
                          className="rounded border border-[#ff3746]/45 bg-[rgba(8,8,12,0.68)] px-2.5 py-1 text-[11px] font-medium text-[#ff453a] hover:border-[#ff3746]/45 cursor-pointer"
                        >
                          End Trial
                        </button>
                      )}
                      {u.accountStatus === "active" ? (
                        <button type="button" onClick={() => void toggleUserStatus(u.id, "suspend")} className="rounded border border-[#ff3746]/45 px-2.5 py-1 text-[11px] text-[#ff453a] cursor-pointer">Suspend</button>
                      ) : (
                        <button type="button" onClick={() => void toggleUserStatus(u.id, "restore")} className="rounded border border-[#30d158]/35 px-2.5 py-1 text-[11px] text-[#30d158] cursor-pointer">Restore</button>
                      )}
                    </div>
                  </div>
                ))}
                {users.length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No matching accounts.</p>}
              </div>
            </section>
          )}

          {/* 6. FEATURE CONTROLS */}
          {section === "flags" && (
            <div className="space-y-4">
              <form onSubmit={e => void saveFlag(e)} className="grid gap-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 sm:grid-cols-[1fr_1fr_90px_auto_auto]">
                <input required value={fKey} onChange={e => setFKey(e.target.value)} placeholder="flag.key" className={`${fieldCls} font-mono`} />
                <input required value={fLabel} onChange={e => setFLabel(e.target.value)} placeholder="Flag label" className={fieldCls} />
                <input type="number" min={0} max={100} value={fRollout} onChange={e => setFRollout(Number(e.target.value))} className={fieldCls} />
                <label className="flex items-center gap-1.5 text-[12px]"><input type="checkbox" checked={fEnabled} onChange={e => setFEnabled(e.target.checked)} className="accent-[#d11a2a]" />On</label>
                <button className="h-9 rounded bg-[#d11a2a] px-3 text-[12px] font-medium text-white cursor-pointer">Save</button>
              </form>
              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
                {(data?.flags ?? []).map(f => (
                  <div key={f.key} className="flex items-center justify-between px-4 py-3 text-[12px]">
                    <div><div className="font-mono text-white">{f.key}</div><div className="text-[11px] text-[#71717a]">{f.label} · {f.rollout_pct}% rollout</div></div>
                    <span className={`font-mono text-[10px] uppercase ${f.enabled ? "text-[#30d158]" : "text-[#71717a]"}`}>{f.enabled ? "Enabled" : "Disabled"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. FEEDBACK & REVIEWS */}
          {section === "feedback" && (
            <section className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
              {(data?.reviews ?? []).map(r => (
                <div key={r.id} className="flex items-center justify-between px-4 py-3 text-[12px]">
                  <span>{r.reviewer_name} · v{r.project_version}</span>
                  <span className="font-mono text-[10px] uppercase text-[#f5f5f7]">{r.decision}</span>
                </div>
              ))}
              {(data?.reviews ?? []).length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No client feedback records yet.</p>}
            </section>
          )}

          {/* 8. ANALYTICS */}
          {section === "analytics" && (
            <section className="overflow-x-auto rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
              <table className="w-full min-w-[760px] text-left text-[12px]">
                <thead className="border-b border-white/[0.08] bg-[rgba(8,8,12,0.68)] text-[#71717a]">
                  <tr>
                    <th className="px-4 py-2.5">Campaign</th>
                    <th className="px-3 py-2.5">Eligible</th>
                    <th className="px-3 py-2.5">Sent</th>
                    <th className="px-3 py-2.5">Delivered</th>
                    <th className="px-3 py-2.5">Viewed</th>
                    <th className="px-3 py-2.5">Activated</th>
                    <th className="px-3 py-2.5">Converted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08] font-mono">
                  {(data?.analytics ?? []).map(a => (
                    <tr key={a.campaignId}>
                      <td className="px-4 py-2.5 font-sans text-white">{a.name}</td>
                      <td className="px-3 py-2.5">{a.funnel.eligible}</td>
                      <td className="px-3 py-2.5">{a.funnel.sent}</td>
                      <td className="px-3 py-2.5">{a.funnel.delivered}</td>
                      <td className="px-3 py-2.5">{a.funnel.viewed}</td>
                      <td className="px-3 py-2.5">{a.funnel.activated}</td>
                      <td className="px-3 py-2.5">{a.funnel.converted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* 9. SECURITY CENTRE */}
          {section === "security" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4">
                <div className="flex items-center gap-2 text-[13px] font-medium text-white"><Activity className="h-4 w-4 text-[#ff453a]" /> Security Event Stream, Diagnostics & Trial Lifecycle</div>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={diagLoading} onClick={() => void loadDiagnostics()} className="h-8 rounded border border-white/[0.11] px-3 text-[11.5px] text-white cursor-pointer">{diagLoading ? "Checking…" : "Load Internal Diagnostics"}</button>
                  <button type="button" disabled={busy} onClick={() => void runTrialExpirySweep()} className="h-8 rounded border border-white/[0.11] px-3 text-[11.5px] text-white cursor-pointer">Run Trial Expiry Sweep</button>
                </div>
              </div>
              {diagnostics && (
                <div className="rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#a1a1aa]">
                    <span>LAYER B INTERNAL DIAGNOSTICS · {diagnostics.runtime.toUpperCase()} · DB {diagnostics.dbLatencyMs}ms</span>
                    <span>{new Date(diagnostics.checkedAt).toLocaleString()}</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {diagnostics.checks.map(c => (
                      <div key={c.id} className="rounded border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-3 py-2 text-[11.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-white">{c.label}</span>
                          <span className={`font-mono text-[10px] uppercase ${c.status === "healthy" ? "text-[#30d158]" : c.status === "error" ? "text-[#ff453a]" : "text-[#ffd60a]"}`}>{c.status}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#a1a1aa]">{c.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
                {(data?.securityEvents ?? []).map(ev => (
                  <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px]">
                    <div><div className="font-medium text-white">{ev.summary}</div><div className="font-mono text-[10px] text-[#71717a]">{ev.event_type} · {ev.severity}</div></div>
                    <span className="font-mono text-[10px] text-[#71717a]">{new Date(ev.created_at).toLocaleString()}</span>
                  </div>
                ))}
                {(data?.securityEvents ?? []).length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No security events recorded.</p>}
              </div>
            </div>
          )}

          {/* 10. AUDIT LOG */}
          {section === "audit" && (
            <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)]">
              {(data?.auditEvents ?? []).map(ev => (
                <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px]">
                  <div><div className="font-medium text-white">{ev.action} <span className="font-mono text-[10px] text-[#71717a]">→ {ev.target_resource}</span></div><div className="font-mono text-[10px] text-[#71717a]">{ev.actor_role} · {ev.outcome}</div></div>
                  <div className="flex items-center gap-1 font-mono text-[10px] text-[#71717a]"><Clock3 className="h-3 w-3" /> {new Date(ev.created_at).toLocaleString()}</div>
                </div>
              ))}
              {(data?.auditEvents ?? []).length === 0 && <p className="p-5 text-[12px] text-[#71717a]">No admin audit records yet.</p>}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
