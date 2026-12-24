"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Radio,
  Square,
  Trash2,
  X
} from "lucide-react";
import {
  SOCIAL_PLATFORM_LIST,
  SOCIAL_PLATFORMS,
  type SocialPlatformId
} from "@/lib/social-platforms";

export type ConnectedSocialAccount = {
  platform: SocialPlatformId;
  accountId: string;
  accountName: string;
  avatarUrl: string | null;
  channelUrl: string | null;
  authMethod: "oauth" | "stream-key";
  liveReady: boolean;
  expiresAt: string | null;
};

export type ProviderOAuthMap = Record<
  SocialPlatformId,
  { oauthMode: "direct" | "google-bridge" | "guided" }
>;

export type ActiveLiveTarget = {
  platform: SocialPlatformId;
  accountName: string;
  ingestUrl: string;
  watchUrl: string | null;
  broadcastId?: string;
};

type DrixDesktopBridge = {
  isDesktop?: boolean;
  openExternalUrl?: (url: string) => Promise<{ ok: boolean; error?: string }>;
};

function getDesktopBridge(): DrixDesktopBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { drixDesktop?: DrixDesktopBridge }).drixDesktop;
}

function PlatformIcon({ platform }: { platform: SocialPlatformId }) {
  switch (platform) {
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path
            fill="currentColor"
            d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.9.5-5.8 0-1.9-.1-3.9-.5-5.8Z"
          />
          <path fill="#0b0b0e" d="M9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="currentColor" />
          <path
            fill="#0b0b0e"
            d="M15.4 12.8l.5-3.2h-3.1V7.5c0-.9.4-1.7 1.8-1.7H16V3.1s-1.3-.2-2.5-.2c-2.5 0-4.2 1.5-4.2 4.3v2.4H6.5v3.2h2.8v7.8a11.2 11.2 0 0 0 3.5 0v-7.8h2.6Z"
          />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="17.5" cy="6.6" r="1.2" fill="currentColor" />
        </svg>
      );
    case "twitch":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path
            fill="currentColor"
            d="M4.3 2L2 5.9v13.7h4.9V22l3.1-2.4h3.9l6.1-6.1V2H4.3Zm13.8 10.6-2.9 2.9h-4.6l-2.6 2v-2H4.5V3.9h13.6v8.7Z"
          />
          <rect x="13.8" y="6.8" width="1.7" height="4.8" fill="currentColor" />
          <rect x="9.5" y="6.8" width="1.7" height="4.8" fill="currentColor" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.6 5.8A4.8 4.8 0 0 1 15 2.4h-3v12.9a2.5 2.5 0 1 1-1.8-2.4V9.8a5.6 5.6 0 1 0 4.8 5.5V9a7.6 7.6 0 0 0 4.6 1.5V7.5a4.8 4.8 0 0 1-3-1.7Z"
          />
        </svg>
      );
  }
}

export function openUrlInBrowser(url: string) {
  const desktop = getDesktopBridge();
  if (desktop?.openExternalUrl) {
    void desktop.openExternalUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * OBS-Studio-Style 1-Click Account Connection & Go Live Deck.
 * Zero API jargon — users click Connect, sign into Google/Facebook/Instagram/Twitch/TikTok
 * in their external browser, and press GO LIVE.
 */
export function SocialConnectPanel({
  mode,
  returnTo = "/live",
  isStreaming = false,
  startingStream = false,
  onStartConnectedStream,
  onStopStream,
  onConnectionsChange,
  onTitleChange
}: {
  mode: "live" | "publishing";
  returnTo?: string;
  isStreaming?: boolean;
  startingStream?: boolean;
  onStartConnectedStream?: (targets: ActiveLiveTarget[]) => Promise<void>;
  onStopStream?: () => void;
  onConnectionsChange?: (connections: ConnectedSocialAccount[]) => void;
  onTitleChange?: (title: string) => void;
}) {
  const [connections, setConnections] = useState<ConnectedSocialAccount[]>([]);
  const [providers, setProviders] = useState<ProviderOAuthMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectingPlatform, setConnectingPlatform] = useState<SocialPlatformId | null>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatformId[]>([]);
  const [streamTitle, setStreamTitle] = useState("DRIX STUDIO Live");
  const [streamDescription, setStreamDescription] = useState("");
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState("");
  const [visibility, setVisibility] = useState<"public" | "unlisted" | "private">("public");
  const [showMetaDetails, setShowMetaDetails] = useState(true);
  const [showSchedulePanel, setShowSchedulePanel] = useState(false);
  const [scheduleStartsAt, setScheduleStartsAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 3_600_000);
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [schedulingLive, setSchedulingLive] = useState(false);
  const [linkedYouTubeBroadcastId, setLinkedYouTubeBroadcastId] = useState<string | null>(null);
  const [preparingLive, setPreparingLive] = useState(false);
  const [activeBroadcasts, setActiveBroadcasts] = useState<ActiveLiveTarget[]>([]);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "info" | "err"; text: string } | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved Title / Description / Visibility / Thumbnail on load
  useEffect(() => {
    if (mode !== "live") return;
    try {
      const raw = window.localStorage.getItem("drix-live-broadcast-meta-v1");
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        title?: string;
        description?: string;
        visibility?: "public" | "unlisted" | "private";
        thumbnailDataUrl?: string | null;
        thumbnailName?: string;
      };
      if (saved.title) {
        setStreamTitle(saved.title);
        onTitleChange?.(saved.title);
      }
      if (typeof saved.description === "string") setStreamDescription(saved.description);
      if (saved.visibility === "public" || saved.visibility === "unlisted" || saved.visibility === "private") {
        setVisibility(saved.visibility);
      }
      if (saved.thumbnailDataUrl) {
        setThumbnailDataUrl(saved.thumbnailDataUrl);
        setThumbnailName(saved.thumbnailName || "thumbnail.jpg");
      }
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (mode !== "live") return;
    onTitleChange?.(streamTitle);
    try {
      window.localStorage.setItem(
        "drix-live-broadcast-meta-v1",
        JSON.stringify({
          title: streamTitle,
          description: streamDescription,
          visibility,
          thumbnailDataUrl: thumbnailDataUrl && thumbnailDataUrl.length < 1_800_000 ? thumbnailDataUrl : null,
          thumbnailName
        })
      );
    } catch {
      // ignore quota errors for large thumbnails
    }
  }, [mode, onTitleChange, streamDescription, streamTitle, thumbnailDataUrl, thumbnailName, visibility]);

  const handleThumbnailSelect = async (file: File | null) => {
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setFeedback({ tone: "err", text: "Choose a JPG, PNG, or WebP image for the stream thumbnail." });
      return;
    }
    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not read image file."));
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);

      // Resize cleanly to 16:9 1280x720 JPEG (under YouTube's 2MB thumbnail limit)
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      const scale = Math.max(1280 / img.naturalWidth, 720 / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, 1280, 720);
      ctx.drawImage(img, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
      let dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      if (dataUrl.length > 1_800_000) {
        dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      }
      setThumbnailDataUrl(dataUrl);
      setThumbnailName(file.name);
      setFeedback({ tone: "ok", text: `Thumbnail ready (${file.name} · 1280×720). Applied automatically on YouTube OAuth.` });
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not process thumbnail image."
      });
    }
  };

  // Guided Quick-Link Modal (for platforms without app-level OAuth or stream-key fallback)
  const [guidedPlatform, setGuidedPlatform] = useState<SocialPlatformId | null>(null);
  const [guidedName, setGuidedName] = useState("");
  const [guidedKey, setGuidedKey] = useState("");
  const [savingGuided, setSavingGuided] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchConnections = useCallback(async () => {
    try {
      const res = await fetch("/api/publishing/connections", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        connections?: ConnectedSocialAccount[];
        providers?: ProviderOAuthMap;
      };
      const nextConns = data.connections ?? [];
      setConnections(nextConns);
      if (data.providers) setProviders(data.providers);
      onConnectionsChange?.(nextConns);

      // Auto-select newly connected platforms in Live Studio so user only needs to press GO LIVE
      setSelectedPlatforms(prev => {
        const connectedIds = nextConns.map(c => c.platform);
        const kept = prev.filter(id => connectedIds.includes(id));
        if (kept.length > 0) return kept;
        return connectedIds.slice(0, 1);
      });
    } catch {
      // Ignore transient network errors (e.g. dev server restart / tab refocus while offline)
    } finally {
      setLoading(false);
    }
  }, [onConnectionsChange]);

  useEffect(() => {
    void fetchConnections();
  }, [fetchConnections]);

  // Listen for instant OAuth completion from external popup/tab OR window focus return from Chrome/Edge
  useEffect(() => {
    const handlePayload = (payload: {
      type?: string;
      platform?: SocialPlatformId;
      accountName?: string;
      message?: string;
    }) => {
      if (payload?.type === "drix:oauth-connected" && payload.platform) {
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
        setConnectingPlatform(null);
        setFeedback({
          tone: "ok",
          text: `${SOCIAL_PLATFORMS[payload.platform]?.name ?? payload.platform} connected${payload.accountName ? ` as ${payload.accountName}` : ""}. Ready to go live!`
        });
        void fetchConnections();
      } else if (payload?.type === "drix:oauth-error") {
        setConnectingPlatform(null);
        setFeedback({
          tone: "err",
          text: payload.message || "Could not finish signing in. Please try again."
        });
      }
    };

    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin) return;
      handlePayload(ev.data as { type?: string; platform?: SocialPlatformId; accountName?: string; message?: string });
    };

    const onFocus = () => {
      void fetchConnections();
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        bc = new BroadcastChannel("drix-oauth");
        bc.onmessage = ev => handlePayload(ev.data);
      }
    } catch {
      bc = null;
    }

    window.addEventListener("message", onMessage);
    window.addEventListener("focus", onFocus);

    // Also inspect URL query params when redirected back in the same tab OR loaded from Broadcast Calendar
    const params = new URLSearchParams(window.location.search);
    const connectedParam = params.get("connected");
    const errParam = params.get("connectError");
    const ytBroadcastParam = params.get("ytBroadcastId");
    const titleParam = params.get("title");
    if (ytBroadcastParam) {
      setLinkedYouTubeBroadcastId(ytBroadcastParam);
      if (titleParam) setStreamTitle(titleParam);
      setSelectedPlatforms(prev =>
        prev.includes("youtube") ? prev : (["youtube", ...prev] as SocialPlatformId[]).slice(0, 3)
      );
      setFeedback({
        tone: "ok",
        text: "Scheduled YouTube broadcast loaded. Press GO LIVE when you're ready to start streaming to it."
      });
    }
    if (connectedParam && connectedParam in SOCIAL_PLATFORMS) {
      setFeedback({
        tone: "ok",
        text: `${SOCIAL_PLATFORMS[connectedParam as SocialPlatformId].name} account connected and ready!`
      });
    } else if (errParam) {
      setFeedback({ tone: "err", text: errParam });
    }

    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("focus", onFocus);
      bc?.close();
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [fetchConnections]);

  async function handleConnectClick(platform: SocialPlatformId) {
    setFeedback(null);
    const modeInfo = providers?.[platform]?.oauthMode ?? (platform === "youtube" ? "google-bridge" : "guided");

    // If platform supports direct 1-click browser sign-in (YouTube Google OAuth, or Meta/Twitch/TikTok when configured)
    if (modeInfo === "direct" || modeInfo === "google-bridge") {
      setConnectingPlatform(platform);
      try {
        const res = await fetch("/api/publishing/oauth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ platform, returnTo, popup: true })
        });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Could not open ${SOCIAL_PLATFORMS[platform].name} sign-in.`);
        }

        const desktop = getDesktopBridge();
        if (desktop?.openExternalUrl) {
          // OBS-style Desktop handoff: launch user's default Chrome/Edge browser directly!
          await desktop.openExternalUrl(data.url);
          setFeedback({
            tone: "info",
            text: `Opened ${SOCIAL_PLATFORMS[platform].name} sign-in in your browser. Complete login there and DRIX STUDIO will connect automatically.`
          });
        } else {
          // Web app: open clean popup window (preserving live cameras/scenes!), fallback to same tab if blocked
          const popup = window.open(
            data.url,
            `drix_connect_${platform}`,
            "width=540,height=700,noopener=no,noreferrer=no"
          );
          if (!popup) {
            window.location.href = data.url.replace("popup=1", "popup=0");
            return;
          }
          setFeedback({
            tone: "info",
            text: `Sign in to ${SOCIAL_PLATFORMS[platform].name} in the browser window to connect your account.`
          });
        }

        // Poll briefly while external browser finishes login so Desktop & Web flip automatically
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        let ticks = 0;
        const beforeNames = new Map(connections.map(c => [c.platform, c.accountId]));
        pollTimerRef.current = setInterval(async () => {
          ticks++;
          if (ticks > 60) {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
            setConnectingPlatform(null);
            return;
          }
          try {
            const check = await fetch("/api/publishing/connections", { cache: "no-store" });
            if (!check.ok) return;
            const json = (await check.json()) as { connections?: ConnectedSocialAccount[] };
            const found = json.connections?.find(c => c.platform === platform);
            if (found && (found.accountId !== beforeNames.get(platform) || !beforeNames.has(platform))) {
              if (pollTimerRef.current) clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
              setConnectingPlatform(null);
              setConnections(json.connections ?? []);
              onConnectionsChange?.(json.connections ?? []);
              setSelectedPlatforms(prev => (prev.includes(platform) ? prev : [...prev, platform].slice(0, 3)));
              setFeedback({
                tone: "ok",
                text: `${SOCIAL_PLATFORMS[platform].name} connected as ${found.accountName}. Ready to go live!`
              });
            }
          } catch {
            // ignore transient check
          }
        }, 2000);
      } catch (err) {
        setConnectingPlatform(null);
        setFeedback({
          tone: "err",
          text: err instanceof Error ? err.message : `Could not connect ${SOCIAL_PLATFORMS[platform].name}.`
        });
      }
      return;
    }

    // Guided 2-step Browser Connect (opens platform Live dashboard in external browser + saves key cleanly)
    setGuidedPlatform(platform);
    setGuidedName("");
    setGuidedKey("");
  }

  async function handleDisconnect(platform: SocialPlatformId) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/publishing/connections?platform=${encodeURIComponent(platform)}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        setFeedback({ tone: "err", text: `Could not disconnect ${SOCIAL_PLATFORMS[platform].name}. Please try again.` });
        return;
      }
      setSelectedPlatforms(prev => prev.filter(p => p !== platform));
      setFeedback({
        tone: "info",
        text: `Disconnected ${SOCIAL_PLATFORMS[platform].name}.`
      });
      await fetchConnections();
    } catch {
      setFeedback({ tone: "err", text: `Network error while disconnecting ${SOCIAL_PLATFORMS[platform].name}. Please try again.` });
    }
  }

  async function handleSaveGuidedConnection() {
    if (!guidedPlatform) return;
    setSavingGuided(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/publishing/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: guidedPlatform,
          accountName: guidedName.trim() || `${SOCIAL_PLATFORMS[guidedPlatform].name} Channel`,
          streamKey: guidedKey.trim()
        })
      });
      const json = (await res.json().catch(() => ({}))) as {
        connection?: ConnectedSocialAccount;
        error?: string;
      };
      if (!res.ok || !json.connection) {
        throw new Error(json.error || "Could not save connection.");
      }
      const linkedPlatform = guidedPlatform;
      setGuidedPlatform(null);
      setGuidedKey("");
      setGuidedName("");
      setSelectedPlatforms(prev => (prev.includes(linkedPlatform) ? prev : [...prev, linkedPlatform].slice(0, 3)));
      setFeedback({
        tone: "ok",
        text: `${SOCIAL_PLATFORMS[linkedPlatform].name} connected as ${json.connection.accountName}. Ready to Go Live!`
      });
      await fetchConnections();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not save connection."
      });
    } finally {
      setSavingGuided(false);
    }
  }

  async function handleGoLiveClick() {
    if (selectedPlatforms.length === 0) {
      setFeedback({
        tone: "err",
        text: "Connect and select at least one platform (YouTube, Facebook, Instagram, Twitch, or TikTok) first."
      });
      return;
    }
    setPreparingLive(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/live/go-live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platforms: selectedPlatforms,
          title: streamTitle.trim() || "DRIX STUDIO Live",
          description: streamDescription.trim(),
          visibility,
          thumbnailDataUrl: thumbnailDataUrl || undefined,
          youtubeBroadcastId: linkedYouTubeBroadcastId || undefined
        })
      });
      const data = (await res.json().catch(() => ({}))) as {
        targets?: ActiveLiveTarget[];
        warnings?: Array<{ platform: SocialPlatformId; message: string }>;
        error?: string;
      };
      if (!res.ok || !data.targets || data.targets.length === 0) {
        throw new Error(data.error || data.warnings?.[0]?.message || "Could not start your live stream.");
      }
      setActiveBroadcasts(data.targets);
      if (data.warnings && data.warnings.length > 0) {
        setFeedback({
          tone: "info",
          text: data.warnings.map(w => w.message).join(" ")
        });
      }
      if (onStartConnectedStream) {
        await onStartConnectedStream(data.targets);
      }
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not start live stream."
      });
    } finally {
      setPreparingLive(false);
    }
  }

  async function handleScheduleYouTubeLive() {
    if (!scheduleStartsAt) {
      setFeedback({ tone: "err", text: "Choose a start date and time to schedule your live stream." });
      return;
    }
    setSchedulingLive(true);
    setFeedback(null);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const res = await fetch("/api/live/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: streamTitle.trim() || "DRIX STUDIO Live",
          description: streamDescription.trim(),
          event_type: "community",
          starts_at: new Date(scheduleStartsAt).toISOString(),
          ends_at: null,
          timezone: tz,
          destinations: selectedPlatforms.map(platform => ({
            platform,
            label: SOCIAL_PLATFORMS[platform]?.name ?? platform
          })),
          scheduleOnYouTube: selectedPlatforms.includes("youtube"),
          visibility,
          thumbnailDataUrl: thumbnailDataUrl || undefined,
          metadata: {}
        })
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        youtube?: { synced: boolean; broadcastId?: string; watchUrl?: string; warning?: string };
      };
      if (!res.ok) throw new Error(data.error || "Could not schedule live stream.");
      setShowSchedulePanel(false);
      if (data.youtube?.synced && data.youtube.broadcastId) {
        setLinkedYouTubeBroadcastId(data.youtube.broadcastId);
        setActiveBroadcasts(prev => [
          ...prev.filter(p => p.platform !== "youtube"),
          {
            platform: "youtube",
            accountName: connections.find(c => c.platform === "youtube")?.accountName || "YouTube",
            ingestUrl: "",
            watchUrl: data.youtube?.watchUrl ?? null,
            broadcastId: data.youtube?.broadcastId
          }
        ]);
        setFeedback({
          tone: "ok",
          text:
            data.youtube.warning ||
            "Scheduled on your YouTube channel! It is now visible in YouTube Studio & Broadcast Calendar."
        });
      } else {
        setFeedback({
          tone: "info",
          text: data.youtube?.warning || "Saved in DRIX Broadcast Calendar."
        });
      }
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not schedule live stream."
      });
    } finally {
      setSchedulingLive(false);
    }
  }

  const togglePlatformSelection = (platform: SocialPlatformId) => {
    setSelectedPlatforms(prev => {
      if (prev.includes(platform)) return prev.filter(p => p !== platform);
      if (prev.length >= 3) return [...prev.slice(1), platform];
      return [...prev, platform];
    });
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-white">
            <Link2 className="h-3.5 w-3.5 text-[#ff453a]" />
            {mode === "live" ? "Connect & Go Live" : "Connected Accounts"}
          </h2>
          <p className="mt-0.5 text-[11px] text-[#a1a1aa]">
            {mode === "live"
              ? "Sign in with your YouTube, Facebook, Instagram, Twitch, or TikTok account — then press Go Live."
              : "Connect your accounts in your browser to upload videos and go live directly from DRIX STUDIO."}
          </p>
        </div>
        {mode === "live" && isStreaming && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ff453a]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#d11a2a]" />
            ON AIR
          </span>
        )}
      </div>

      {/* 5 Clean Account Connection Cards */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {SOCIAL_PLATFORM_LIST.map(platform => {
          const conn = connections.find(c => c.platform === platform.id);
          const isSelected = selectedPlatforms.includes(platform.id);
          const isConnecting = connectingPlatform === platform.id;
          const oauthMode = providers?.[platform.id]?.oauthMode;

          return (
            <div
              key={platform.id}
              className={`flex flex-col justify-between rounded-xl border p-3 transition-all ${
                conn && isSelected && mode === "live"
                  ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.12)]"
                  : conn
                    ? "border-white/[0.14] bg-white/[0.045]"
                    : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.14] hover:bg-white/[0.04]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
                    <PlatformIcon platform={platform.id} />
                    {platform.name}
                  </span>
                  {conn ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(48,209,88,0.16)] px-1.5 py-0.5 text-[9px] font-semibold text-[#30d158]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Connected
                    </span>
                  ) : (
                    <span className="text-[9px] text-[#71717a]">Not linked</span>
                  )}
                </div>

                {conn ? (
                  <div className="mt-2 space-y-1">
                    <div className="truncate text-[11px] font-medium text-[#f5f5f7]">
                      {conn.accountName}
                    </div>
                    {mode === "live" && (
                      <button
                        type="button"
                        disabled={isStreaming}
                        onClick={() => togglePlatformSelection(platform.id)}
                        className={`mt-1 inline-flex h-6 w-full items-center justify-center gap-1 rounded-[4px] border text-[10px] font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                          isSelected
                            ? "border-[#ff3746]/50 bg-[#d11a2a] text-white"
                            : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-white"
                        }`}
                      >
                        {isSelected ? <Check className="h-3 w-3" /> : null}
                        {isSelected ? "Selected for Live" : "Stream Here"}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-[10.5px] leading-snug text-[#71717a]">
                    {mode === "publishing" ? platform.formatNotes : platform.tagline}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center gap-1.5">
                {conn ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openUrlInBrowser(conn.channelUrl || platform.liveDashboardUrl)}
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[10.5px] font-medium text-[#f5f5f7] hover:border-white/[0.13] hover:text-white cursor-pointer"
                    >
                      Open <ExternalLink className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isStreaming}
                      onClick={() => void handleDisconnect(platform.id)}
                      title={`Disconnect ${platform.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-[#ff3746]/50 hover:text-[#ff453a] disabled:opacity-40 cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={loading || isConnecting}
                      onClick={() => void handleConnectClick(platform.id)}
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.08] text-[11px] font-medium text-[#f5f5f7] transition-colors hover:bg-white/[0.14] disabled:opacity-45 cursor-pointer"
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Browser…
                        </>
                      ) : (
                        <>Connect {platform.name}</>
                      )}
                    </button>
                    {platform.id === "youtube" && oauthMode !== "guided" && (
                      <button
                        type="button"
                        onClick={() => {
                          setGuidedPlatform("youtube");
                          setGuidedName("");
                          setGuidedKey("");
                        }}
                        title="Or connect YouTube with your Stream Key"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:border-white/[0.13] hover:text-white cursor-pointer"
                      >
                        <KeyRound className="h-3 w-3" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Broadcast Control Strip (Only in Live Studio) */}
      {mode === "live" && (
        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={streamTitle}
                onChange={e => setStreamTitle(e.target.value)}
                disabled={isStreaming}
                maxLength={100}
                placeholder="Live stream title (e.g. Sunday Service Live)"
                aria-label="Live stream title"
                className="h-9 min-w-0 flex-1 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 text-[12px] text-white placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none disabled:opacity-55"
              />
              <select
                value={visibility}
                onChange={e => setVisibility(e.target.value as "public" | "unlisted" | "private")}
                disabled={isStreaming}
                aria-label="Stream visibility"
                className="h-9 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11.5px] text-[#f5f5f7] cursor-pointer disabled:opacity-55"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private (Test)</option>
              </select>
              <button
                type="button"
                onClick={() => setShowMetaDetails(v => !v)}
                className="h-9 shrink-0 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11px] font-medium text-[#a1a1aa] hover:border-white/[0.13] hover:text-white cursor-pointer"
              >
                {showMetaDetails ? "Hide Details" : "Desc & Thumbnail"}
              </button>
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={() => {
                  onStopStream?.();
                  if (activeBroadcasts.length > 0) {
                    const ending = activeBroadcasts;
                    setActiveBroadcasts([]);
                    setFeedback({
                      tone: "info",
                      text: `Ending live stream on ${ending.map(b => SOCIAL_PLATFORMS[b.platform].name).join(", ")}…`
                    });
                  }
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[rgba(209,26,42,0.16)] border border-[#ff3746]/50 px-5 text-[12px] font-semibold text-[#ff453a] hover:bg-[rgba(209,26,42,0.24)] cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                End Stream
              </button>
            ) : (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={preparingLive || startingStream}
                  onClick={() => setShowSchedulePanel(v => !v)}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    showSchedulePanel
                      ? "border-[#ff3746]/45 bg-[rgba(209,26,42,0.14)] text-[#f5f5f7]"
                      : "border-white/[0.14] bg-white/[0.07] text-[#f5f5f7] hover:bg-white/[0.13]"
                  }`}
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Schedule
                </button>
                <button
                  type="button"
                  disabled={preparingLive || startingStream || selectedPlatforms.length === 0}
                  onClick={() => void handleGoLiveClick()}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#d11a2a] px-6 text-[12.5px] font-semibold text-white shadow-lg shadow-[#d11a2a]/25 transition-colors hover:bg-[#ff3746] disabled:opacity-35 cursor-pointer"
                >
                  {preparingLive || startingStream ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Going Live…
                    </>
                  ) : (
                    <>
                      <Radio className="h-3.5 w-3.5" />
                      GO LIVE{selectedPlatforms.length > 0 ? ` (${selectedPlatforms.length})` : ""}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {linkedYouTubeBroadcastId && !isStreaming && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#30d158]/35 bg-[rgba(48,209,88,0.12)] px-3 py-1.5 text-[11px] text-[#30d158]">
              <span>
                Linked to scheduled YouTube broadcast (<span className="font-mono">{linkedYouTubeBroadcastId}</span>) — press <strong>GO LIVE</strong> to stream straight into it.
              </span>
              <button
                type="button"
                onClick={() => setLinkedYouTubeBroadcastId(null)}
                className="text-[#f5f5f7] underline hover:text-white cursor-pointer"
              >
                Unlink
              </button>
            </div>
          )}

          {showSchedulePanel && !isStreaming && (
            <div className="flex flex-col gap-2.5 rounded-lg border border-white/[0.11] bg-white/[0.04] p-3 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1 space-y-1 text-[10px] text-[#a1a1aa]">
                <span>Schedule Start Date &amp; Time (publishes immediately to your YouTube channel)</span>
                <input
                  type="datetime-local"
                  value={scheduleStartsAt}
                  onChange={e => setScheduleStartsAt(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 text-[12px] text-[#f5f5f7] outline-none focus:border-[#ff3746]/50"
                />
              </label>
              <button
                type="button"
                disabled={schedulingLive || selectedPlatforms.length === 0}
                onClick={() => void handleScheduleYouTubeLive()}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#d11a2a] px-4 text-[11.5px] font-semibold text-white hover:bg-[#ff3746] disabled:opacity-40 cursor-pointer"
              >
                {schedulingLive ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarClock className="h-3.5 w-3.5" />}
                {schedulingLive ? "Scheduling…" : "Publish Scheduled Live"}
              </button>
            </div>
          )}

          {showMetaDetails && (
            <div className="grid grid-cols-1 gap-2.5 border-t border-white/[0.09] pt-2.5 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                  <span>Stream Description (sent to YouTube &amp; Facebook)</span>
                  <span className="font-mono">{streamDescription.length}/4000</span>
                </div>
                <textarea
                  value={streamDescription}
                  onChange={e => setStreamDescription(e.target.value)}
                  disabled={isStreaming}
                  maxLength={4000}
                  rows={2}
                  placeholder="Describe your live stream, schedule, guests, links, or hashtags…"
                  aria-label="Live stream description"
                  className="w-full resize-y rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[11.5px] leading-relaxed text-white placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none disabled:opacity-55"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                  <span>Thumbnail (16:9 · 1280×720)</span>
                  {thumbnailDataUrl && !isStreaming && (
                    <button
                      type="button"
                      onClick={() => {
                        setThumbnailDataUrl(null);
                        setThumbnailName("");
                      }}
                      className="inline-flex items-center gap-0.5 text-[#ff453a] hover:text-[#ff453a] cursor-pointer"
                    >
                      <Trash2 className="h-2.5 w-2.5" /> Clear
                    </button>
                  )}
                </div>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={e => {
                    void handleThumbnailSelect(e.target.files?.[0] ?? null);
                    e.currentTarget.value = "";
                  }}
                />
                {thumbnailDataUrl ? (
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={() => thumbInputRef.current?.click()}
                    className="group relative aspect-video w-full overflow-hidden rounded-[4px] border border-white/[0.09] bg-black cursor-pointer disabled:opacity-70"
                    title={`Click to change thumbnail (${thumbnailName})`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumbnailDataUrl} alt="Stream thumbnail preview" className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-[9.5px] text-[#f5f5f7] opacity-90 group-hover:opacity-100">
                      {thumbnailName || "Custom thumbnail"} · Click to replace
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={() => thumbInputRef.current?.click()}
                    className="flex h-[58px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-dashed border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] font-medium text-[#a1a1aa] hover:border-[#ff3746]/50 hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload Thumbnail
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Live Watch Links */}
      {mode === "live" && activeBroadcasts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[5px] border border-white/[0.09] bg-[rgba(48,209,88,0.16)] px-3 py-2 text-[11px] text-[#30d158]">
          <span className="font-semibold">Live stream ready:</span>
          {activeBroadcasts.map(target => (
            <button
              key={target.platform}
              type="button"
              onClick={() => target.watchUrl && openUrlInBrowser(target.watchUrl)}
              className="inline-flex items-center gap-1 rounded border border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] px-2 py-0.5 text-[10.5px] font-medium text-white hover:border-[#30d158]/40 cursor-pointer"
            >
              Watch on {SOCIAL_PLATFORMS[target.platform].name}
              <ExternalLink className="h-2.5 w-2.5" />
            </button>
          ))}
        </div>
      )}

      {/* Clear, Friendly Status Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-[5px] border px-3 py-2 text-[11.5px] ${
            feedback.tone === "ok"
              ? "border-[#30d158]/40 bg-[rgba(48,209,88,0.16)] text-[#30d158]"
              : feedback.tone === "err"
                ? "border-[#ff3746]/50 bg-[rgba(209,26,42,0.16)] text-[#ff453a]"
                : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#f5f5f7]"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Guided 2-Step Browser Connect Modal (Zero API / RTMP Jargon!) */}
      {guidedPlatform && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
          onClick={() => setGuidedPlatform(null)}
        >
          <div
            className="w-full max-w-[440px] rounded-[8px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-5 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
                <PlatformIcon platform={guidedPlatform} />
                Connect {SOCIAL_PLATFORMS[guidedPlatform].name}
              </div>
              <button
                type="button"
                onClick={() => setGuidedPlatform(null)}
                className="rounded p-1 text-[#a1a1aa] hover:bg-[rgba(18,18,24,0.58)] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Step 1 */}
              <div className="space-y-2 rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3">
                <div className="text-[11px] font-semibold text-white">
                  Step 1 — Sign in on {SOCIAL_PLATFORMS[guidedPlatform].name}
                </div>
                <p className="text-[11px] leading-relaxed text-[#a1a1aa]">
                  {SOCIAL_PLATFORMS[guidedPlatform].quickConnectHint}
                </p>
                <button
                  type="button"
                  onClick={() => openUrlInBrowser(SOCIAL_PLATFORMS[guidedPlatform].liveDashboardUrl)}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[11.5px] font-medium text-white hover:border-white/[0.13] hover:bg-[rgba(18,18,24,0.58)] cursor-pointer"
                >
                  Open {SOCIAL_PLATFORMS[guidedPlatform].name} in Browser
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Step 2 */}
              <div className="space-y-2.5 rounded-[6px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3">
                <div className="text-[11px] font-semibold text-white">
                  Step 2 — Paste your Stream Key once
                </div>
                <input
                  type="text"
                  value={guidedName}
                  onChange={e => setGuidedName(e.target.value)}
                  placeholder={`Channel or Page name (e.g. My ${SOCIAL_PLATFORMS[guidedPlatform].name})`}
                  className="h-8 w-full rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11.5px] text-white placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
                />
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={guidedKey}
                  onChange={e => setGuidedKey(e.target.value)}
                  placeholder="Paste your Stream Key (NOT the rtmp:// Server URL)"
                  className="h-8 w-full rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 text-[11.5px] text-white placeholder:text-[#71717a] focus:border-[#ff3746]/50 focus:outline-none"
                />
                <p className="text-[10px] text-[#71717a]">
                  Copy only the Stream Key (e.g. xxxx-xxxx-xxxx-xxxx), not the rtmp:// server address. Saved securely for next time.
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGuidedPlatform(null)}
                className="h-8 rounded-[4px] border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3.5 text-[11.5px] text-[#f5f5f7] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingGuided || guidedKey.trim().length < 6}
                onClick={() => void handleSaveGuidedConnection()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#d11a2a] px-4 text-[11.5px] font-semibold text-white hover:bg-[#d11a2a] disabled:opacity-40 cursor-pointer"
              >
                {savingGuided ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                Save &amp; Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
