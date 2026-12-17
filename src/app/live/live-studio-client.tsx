"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  FolderPlus,
  Globe,
  Mic,
  MicOff,
  Monitor,
  Radio,
  RefreshCw,
  Smartphone,
  Square,
  Type
} from "lucide-react";
import { SocialConnectPanel, type ActiveLiveTarget } from "@/components/social-connect-panel";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/timecode";
import { BROADCAST_ENCODER_PROFILES, createBroadcastGraphicsPreset, drawBroadcastGraphics, resolveBroadcastEncoderProfile, type BroadcastEncoderPreset, type BroadcastGraphicsConfig } from "@/lib/live-broadcast-engine";
import { BroadcastGraphicsPanel } from "@/components/live/broadcast-graphics-panel";
import { drawLiveGraphicTemplate, validateLiveGraphicTemplate, type LiveGraphicCommand } from "@/lib/live-graphic-template";
import { ReplayBufferPanel } from "@/components/live/replay-buffer-panel";
import { BroadcastAudioProcessingPanel } from "@/components/live/broadcast-audio-processing-panel";

type ProjectOption = { id: string; name: string };

type SceneMode =
  | "cam1"
  | "cam2"
  | "cam3"
  | "cam4"
  | "net"
  | "split2"
  | "quad4"
  | "screen_pip";

type TransitionType = "cut" | "fade" | "wipe";
type ScenePreset = {
  id: string;
  name: string;
  scene: SceneMode;
  previewScene: SceneMode;
  transition: TransitionType;
  showLowerThird: boolean;
  lowerThirdTitle: string;
  lowerThirdSub: string;
  graphics?: BroadcastGraphicsConfig;
};

type CamSlotIndex = 0 | 1 | 2 | 3;
type AuxMixerChannel = { id: number; deviceId: string; live: boolean; muted: boolean; gain: number; pan: number; peak: number };

function classifyCameraDevice(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("ndi")) return "NDI Virtual";
  if (l.includes("droidcam") || l.includes("iriun") || l.includes("epoccam") || l.includes("camo")) {
    return "Mobile / Phone Cam";
  }
  if (l.includes("virtual") || l.includes("snap")) return "Virtual Camera";
  if (l.includes("cam link") || l.includes("elgato") || l.includes("capture") || l.includes("hdmi") || l.includes("blackmagic") || l.includes("magewell")) {
    return "USB Capture Card";
  }
  if (l.includes("integrated") || l.includes("facetime") || l.includes("built-in") || l.includes("hd user")) {
    return "Built-in Laptop";
  }
  return "USB / External Cam";
}

export function LiveStudioClient({
  projects,
  userId
}: {
  projects: ProjectOption[];
  userId: string;
}) {
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [camDeviceIds, setCamDeviceIds] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [camLive, setCamLive] = useState<[boolean, boolean, boolean, boolean]>([false, false, false, false]);
  const [screenLive, setScreenLive] = useState(false);

  // Network / IP / VDO.Ninja / Mobile / RTSP / NDI Stream
  const [netUrl, setNetUrl] = useState("");
  const [netEmbedUrl, setNetEmbedUrl] = useState("");
  const [netMode, setNetMode] = useState<"off" | "mjpeg" | "video" | "iframe">("off");
  const [netInfo, setNetInfo] = useState<string>("");
  const [bridgeCmd, setBridgeCmd] = useState<string>("");
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Audio Mixer
  const [micId, setMicId] = useState("");
  const [micLive, setMicLive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [micGain, setMicGain] = useState(1.0);
  const [micPan, setMicPan] = useState(0);
  const [peakLevel, setPeakLevel] = useState(0);
  const [micPeakDb, setMicPeakDb] = useState(-60);
  const [clipping, setClipping] = useState(false);
  const [masterGain, setMasterGain] = useState(1);
  const [masterMuted, setMasterMuted] = useState(false);
  const [monitorEnabled, setMonitorEnabled] = useState(false);
  const [compressorThreshold, setCompressorThreshold] = useState(-3);
  const [compressorRatio, setCompressorRatio] = useState(3);
  const [highPassEnabled, setHighPassEnabled] = useState(true);
  const [auxChannels, setAuxChannels] = useState<AuxMixerChannel[]>([
    { id: 2, deviceId: "", live: false, muted: false, gain: 1, pan: 0, peak: 0 },
    { id: 3, deviceId: "", live: false, muted: false, gain: 1, pan: 0, peak: 0 },
    { id: 4, deviceId: "", live: false, muted: false, gain: 1, pan: 0, peak: 0 }
  ]);

  // Switcher & Graphics (DRIX Dual-Bus PVW -> PGM + Broadcast Bitrate/FPS)
  const [scene, setScene] = useState<SceneMode>("cam1");
  const [previewScene, setPreviewScene] = useState<SceneMode>("cam2");
  const [scenePresets, setScenePresets] = useState<ScenePreset[]>([]);
  const [scenePresetName, setScenePresetName] = useState("");
  const [selectedScenePresetId, setSelectedScenePresetId] = useState("");
  const [transition, setTransition] = useState<TransitionType>("cut");
  const [encoderPreset, setEncoderPreset] = useState<BroadcastEncoderPreset>("fullhd-1080p30");
  const [liveTelemetry, setLiveTelemetry] = useState<{ fps: number; bitrateKbps: number; uptimeSec: number; transport: "desktop" | "web" | null }>({ fps: 0, bitrateKbps: 0, uptimeSec: 0, transport: null });
  const webRtmpSessionIdRef = useRef<string | null>(null);
  const webRtmpTokenRef = useRef<string | null>(null);
  const webRtmpAbortedRef = useRef(false);
  const webRtmpPollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [graphics, setGraphics] = useState<BroadcastGraphicsConfig>(() => ({ ...createBroadcastGraphicsPreset("news"), enabled: false }));
  const [programGraphics, setProgramGraphics] = useState<BroadcastGraphicsConfig>(() => ({ ...createBroadcastGraphicsPreset("news"), enabled: false }));
  const [customGraphicPreview, setCustomGraphicPreview] = useState<LiveGraphicCommand | null>(null);
  const [customGraphicProgram, setCustomGraphicProgram] = useState<LiveGraphicCommand | null>(null);
  const [recFps, setRecFps] = useState<30 | 60>(30);
  const [recBitrateMbps, setRecBitrateMbps] = useState<4 | 8 | 14>(8);
  const [showLowerThird, setShowLowerThird] = useState(false);
  const [lowerThirdTitle, setLowerThirdTitle] = useState("DRIX STUDIO LIVE");
  const [lowerThirdSub, setLowerThirdSub] = useState("Multi-Camera Broadcast Feed");

  // Recording & Project Save
  const [recording, setRecording] = useState(false);
  const [rtmpOutputUrl, setRtmpOutputUrl] = useState("");
  const [rtmpOutputUrl2, setRtmpOutputUrl2] = useState("");
  const [rtmpOutputUrl3, setRtmpOutputUrl3] = useState("");
  const [showAdvancedRtmp, setShowAdvancedRtmp] = useState(false);
  const [rtmpDestinationStatuses, setRtmpDestinationStatuses] = useState<Record<string, { state: string; detail: string }>>({});
  const [rtmpOutputLive, setRtmpOutputLive] = useState(false);
  const [rtmpOutputStarting, setRtmpOutputStarting] = useState(false);
  const [rtmpConnectionState, setRtmpConnectionState] = useState("standby");
  const [rtmpConnectionDetail, setRtmpConnectionDetail] = useState("");
  const [ndiSourceName, setNdiSourceName] = useState("DRIX STUDIO Program");
  const [ndiOutputLive, setNdiOutputLive] = useState(false);
  const [ndiOutputStarting, setNdiOutputStarting] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [savingToProject, setSavingToProject] = useState(false);
  const [status, setStatus] = useState("Click Scan Cameras & Mics to detect built-in webcams, USB capture cards, virtual cameras, and microphones.");

  // Refs
  const programCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const multiviewCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([null, null, null, null]);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const camVideoRefs = useRef<(HTMLVideoElement | null)[]>([null, null, null, null]);
  const camStreamRefs = useRef<(MediaStream | null)[]>([null, null, null, null]);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const netImgRef = useRef<HTMLImageElement | null>(null);
  const netVideoRef = useRef<HTMLVideoElement | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const micPanNodeRef = useRef<StereoPannerNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const masterCompressorRef = useRef<DynamicsCompressorNode | null>(null);
  const masterHighPassRef = useRef<BiquadFilterNode | null>(null);
  const monitorGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mixDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const auxStreamRefs = useRef<(MediaStream | null)[]>([null, null, null]);
  const auxGainRefs = useRef<(GainNode | null)[]>([null, null, null]);
  const auxPanRefs = useRef<(StereoPannerNode | null)[]>([null, null, null]);
  const auxAnalyserRefs = useRef<(AnalyserNode | null)[]>([null, null, null]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const rtmpRecorderRef = useRef<MediaRecorder | null>(null);
  const rtmpWriteQueueRef = useRef<Promise<void>>(Promise.resolve());
  const rtmpAutoReconnectEnabledRef = useRef(false);
  const rtmpReconnectAttemptsRef = useRef(0);
  const rtmpReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtmpReconnectHandlerRef = useRef<() => void>(() => {});
  const chunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeAlphaRef = useRef(1);
  const wipeProgressRef = useRef(1);
  const wipeSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const graphicsRef = useRef(graphics);
  const programGraphicsRef = useRef(programGraphics);
  const customGraphicPreviewRef = useRef<LiveGraphicCommand | null>(null);
  const customGraphicProgramRef = useRef<LiveGraphicCommand | null>(null);
  graphicsRef.current = graphics;
  programGraphicsRef.current = programGraphics;
  customGraphicPreviewRef.current = customGraphicPreview;
  customGraphicProgramRef.current = customGraphicProgram;
  const sceneRef = useRef<SceneMode>(scene);
  const previewSceneRef = useRef<SceneMode>(previewScene);
  const showLowerThirdRef = useRef(showLowerThird);
  const lowerThirdTitleRef = useRef(lowerThirdTitle);
  const lowerThirdSubRef = useRef(lowerThirdSub);
  const netModeRef = useRef(netMode);

  useEffect(() => {
    const applyIncomingTemplate = (template: unknown) => {
      if (!validateLiveGraphicTemplate(template)) {
        setStatus("Rejected an unsupported graphics template package.");
        return;
      }
      const command: LiveGraphicCommand = { active: true, template, changedAt: Date.now() };
      customGraphicPreviewRef.current = command;
      setCustomGraphicPreview(command);
      if (customGraphicProgramRef.current?.active && customGraphicProgramRef.current.template.id === template.id) {
        const liveCmd: LiveGraphicCommand = {
          active: true,
          template,
          changedAt: customGraphicProgramRef.current.changedAt
        };
        customGraphicProgramRef.current = liveCmd;
        setCustomGraphicProgram(liveCmd);
        setStatus(`Live graphic updated on air: ${template.name}.`);
      } else {
        setStatus(`Custom graphic ready in Preview: ${template.name}. Take it to Program when ready.`);
      }
    };
    const acceptHandoff = (raw: string | null) => {
      if (!raw) return;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !("template" in parsed)) return;
        applyIncomingTemplate((parsed as { template: unknown }).template);
      } catch {
        setStatus("Could not read the incoming graphics template.");
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "drix_live_graphic_handoff_v1") acceptHandoff(event.newValue);
    };
    const onHandoff = (event: Event) => {
      const detail = (event as CustomEvent<{ template: unknown }>).detail;
      if (detail?.template) applyIncomingTemplate(detail.template);
    };
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("drix-live-graphics");
        channel.onmessage = (event: MessageEvent<{ template?: unknown }>) => {
          if (event.data?.template) applyIncomingTemplate(event.data.template);
        };
      } catch {
        channel = null;
      }
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("drix-live-graphic-handoff", onHandoff);
    acceptHandoff(localStorage.getItem("drix_live_graphic_handoff_v1"));
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("drix-live-graphic-handoff", onHandoff);
      try { channel?.close(); } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);
  useEffect(() => {
    showLowerThirdRef.current = showLowerThird;
    lowerThirdTitleRef.current = lowerThirdTitle;
    lowerThirdSubRef.current = lowerThirdSub;
  }, [showLowerThird, lowerThirdTitle, lowerThirdSub]);
  useEffect(() => {
    netModeRef.current = netMode;
  }, [netMode]);

  const scanDevices = useCallback(
    async (requestPermission = false) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices) {
        setStatus(
          "Camera API unavailable in this context. Open DRIX STUDIO on http://localhost:4000, HTTPS, or the Desktop App."
        );
        return;
      }
      try {
        if (requestPermission && navigator.mediaDevices.getUserMedia) {
          // Unlock OS/browser camera & microphone device labels and real deviceIds
          try {
            const probe = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            probe.getTracks().forEach(t => t.stop());
          } catch {
            try {
              const vProbe = await navigator.mediaDevices.getUserMedia({ video: true });
              vProbe.getTracks().forEach(t => t.stop());
            } catch {
              try {
                const aProbe = await navigator.mediaDevices.getUserMedia({ audio: true });
                aProbe.getTracks().forEach(t => t.stop());
              } catch {
                // proceed to enumerate whatever is visible
              }
            }
          }
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        const vids = devices.filter(d => d.kind === "videoinput");
        const auds = devices.filter(d => d.kind === "audioinput");
        setVideoDevices(vids);
        setAudioDevices(auds);
        setCamDeviceIds(prev => [
          prev[0] || vids[0]?.deviceId || "",
          prev[1] || vids[1]?.deviceId || vids[0]?.deviceId || "",
          prev[2] || vids[2]?.deviceId || "",
          prev[3] || vids[3]?.deviceId || ""
        ]);
        if (!micId && auds[0]?.deviceId) setMicId(auds[0].deviceId);
        if (vids.length === 0) {
          setStatus(
            "No camera detected yet. Click 'Scan Cameras & Mics' to grant Windows camera permission, or verify your webcam isn't locked by another app."
          );
        } else {
          const namedCount = vids.filter(v => v.label).length;
          setStatus(
            namedCount > 0
              ? `Ready: detected ${vids.length} camera(s) and ${auds.length} microphone(s). Click CONNECT on CAM 1.`
              : `Detected ${vids.length} camera(s). Click 'Scan Cameras & Mics' or CONNECT to unlock camera names.`
          );
        }
      } catch (err) {
        setStatus(`Device scan error: ${err instanceof Error ? err.message : "Permission denied"}`);
      }
    },
    [micId]
  );

  useEffect(() => {
    const desktop = (window as Window & {
      drixDesktop?: {
        onRtmpStatus?: (callback: (event: { state: string; detail: string; at?: number } | string) => void) => () => void;
        onRtmpDestinationStatus?: (callback: (event: { id: string; state: string; detail: string }) => void) => () => void;
        onNdiStatus?: (callback: (message: string) => void) => () => void;
      };
    }).drixDesktop;
    const unsubscribeDestinations = desktop?.onRtmpDestinationStatus?.(event => {
      setRtmpDestinationStatuses(current => {
        const next = { ...current, [event.id]: { state: event.state, detail: event.detail } };
        if (event.state === "publishing") setRtmpConnectionState("publishing");
        if (["disconnected", "error", "backpressure", "transport-error"].includes(event.state)) {
          setStatus("RTMP " + event.id + ": " + event.detail);
          const expected = [rtmpOutputUrl, rtmpOutputUrl2, rtmpOutputUrl3].filter(value => value.trim()).length;
          const terminal = Object.values(next).filter(item => ["disconnected", "error", "stopped"].includes(item.state)).length;
          if (expected > 0 && terminal >= expected) {
            setRtmpOutputLive(false);
            if (rtmpRecorderRef.current?.state === "recording") rtmpRecorderRef.current.stop();
          } else {
            setRtmpConnectionState("degraded");
          }
        }
        return next;
      });
    });
    const unsubscribeNdi = desktop?.onNdiStatus?.(message => {
      if (message.toLowerCase().includes("error") || message.toLowerCase().includes("failed") || message.toLowerCase().includes("exited")) {
        setNdiOutputLive(false);
        setStatus(`NDI: ${message}`);
      }
    });
    const unsubscribe = desktop?.onRtmpStatus?.(event => {
      const state = typeof event === "string" ? "diagnostic" : event.state;
      const detail = typeof event === "string" ? event : event.detail;
      if (state !== "stats" && state !== "diagnostic") setRtmpConnectionState(state || "diagnostic");
      if (detail) setRtmpConnectionDetail(detail);
      if (state === "disconnected" || state === "error") {
        setRtmpOutputLive(false);
        if (rtmpRecorderRef.current?.state === "recording") rtmpRecorderRef.current.stop();
        setStatus(`RTMP disconnected: ${detail || "Publisher process stopped."}`);
        rtmpReconnectHandlerRef.current();
      } else if (state === "connection-error" || state === "transport-error" || state === "backpressure") {
        setStatus(`RTMP ${state}: ${detail}`);
      } else if (state === "publishing") {
        setStatus("RTMP publisher is sending media.");
      }
    });
    return () => { unsubscribe?.(); unsubscribeNdi?.(); unsubscribeDestinations?.(); };
  }, []);

  useEffect(() => {
    if (!ndiOutputLive) return;
    const desktop = (window as Window & {
      drixDesktop?: {
        sendNdiFrame?: (frame: ArrayBuffer, width: number, height: number) => void;
        sendNdiAudio?: (frame: ArrayBuffer, sampleRate: number, channels: number, samples: number) => void;
      };
    }).drixDesktop;
    if (!desktop?.sendNdiFrame) return;
    let active = true;
    let lastFrameAt = 0;
    let animationFrame = 0;
    const sendFrame = (timestamp: number) => {
      if (!active) return;
      if (timestamp - lastFrameAt >= 66) {
        lastFrameAt = timestamp;
        const canvas = programCanvasRef.current;
        const context = canvas?.getContext("2d", { willReadFrequently: true });
        if (canvas && context) {
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const frameBuffer = pixels.data.buffer.slice(pixels.data.byteOffset, pixels.data.byteOffset + pixels.data.byteLength) as ArrayBuffer;
          desktop.sendNdiFrame?.(frameBuffer, canvas.width, canvas.height);
        }
      }
      animationFrame = window.requestAnimationFrame(sendFrame);
    };
    animationFrame = window.requestAnimationFrame(sendFrame);

    // Tap the post-master broadcast stream and forward short interleaved float PCM blocks.
    // The zero-gain monitor branch keeps ScriptProcessor callbacks active without audible duplication.
    const ctx = audioCtxRef.current;
    const destination = mixDestRef.current;
    let audioSource: MediaStreamAudioSourceNode | null = null;
    let audioProcessor: ScriptProcessorNode | null = null;
    let silentOutput: GainNode | null = null;
    if (ctx && destination && desktop.sendNdiAudio) {
      audioSource = ctx.createMediaStreamSource(destination.stream);
      audioProcessor = ctx.createScriptProcessor(1024, 2, 2);
      silentOutput = ctx.createGain();
      silentOutput.gain.value = 0;
      audioProcessor.onaudioprocess = event => {
        if (!active) return;
        const input = event.inputBuffer;
        const samples = input.length;
        if (!samples) return;
        const left = input.getChannelData(0);
        const right = input.numberOfChannels > 1 ? input.getChannelData(1) : left;
        const interleaved = new Float32Array(samples * 2);
        for (let i = 0; i < samples; i++) {
          interleaved[i * 2] = left[i];
          interleaved[i * 2 + 1] = right[i];
        }
        const pcmBuffer = interleaved.buffer.slice(0) as ArrayBuffer;
        desktop.sendNdiAudio?.(pcmBuffer, ctx.sampleRate, 2, samples);
      };
      audioSource.connect(audioProcessor);
      audioProcessor.connect(silentOutput);
      silentOutput.connect(ctx.destination);
    }

    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrame);
      if (audioProcessor) {
        audioProcessor.onaudioprocess = null;
        audioProcessor.disconnect();
      }
      audioSource?.disconnect();
      silentOutput?.disconnect();
    };
  }, [ndiOutputLive]);

  useEffect(() => {
    void scanDevices(false);
    const onChange = () => void scanDevices(false);
    navigator.mediaDevices?.addEventListener?.("devicechange", onChange);
    const streams = camStreamRefs.current;
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", onChange);
      streams.forEach(s => s?.getTracks().forEach(t => t.stop()));
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      auxStreamRefs.current.forEach(stream => stream?.getTracks().forEach(track => track.stop()));
    };
  }, [scanDevices]);

  async function toggleCamera(slot: CamSlotIndex) {
    if (camLive[slot]) {
      camStreamRefs.current[slot]?.getTracks().forEach(t => t.stop());
      camStreamRefs.current[slot] = null;
      setCamLive(prev => prev.map((v, i) => (i === slot ? false : v)) as [boolean, boolean, boolean, boolean]);
      setStatus(`CAM ${slot + 1} disconnected.`);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Camera API not available. Ensure you are running on localhost, HTTPS, or DRIX Desktop.");
      return;
    }

    try {
      const devId = camDeviceIds[slot];
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: devId
            ? { deviceId: { ideal: devId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: resolveBroadcastEncoderProfile(encoderPreset).fps } }
            : { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: resolveBroadcastEncoderProfile(encoderPreset).fps } },
          audio: false
        });
      } catch {
        // Automatic universal fallback for built-in laptop cameras / strict drivers
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      camStreamRefs.current[slot] = stream;
      const vid = camVideoRefs.current[slot];
      if (vid) {
        vid.srcObject = stream;
        await vid.play();
      }
      const trackLabel = stream.getVideoTracks()[0]?.label || `Camera ${slot + 1}`;
      const settings = stream.getVideoTracks()[0]?.getSettings?.();
      setCamLive(prev => prev.map((v, i) => (i === slot ? true : v)) as [boolean, boolean, boolean, boolean]);
      await scanDevices(false);
      setStatus(
        `CAM ${slot + 1} LIVE: ${trackLabel}${settings?.width ? ` (${settings.width}×${settings.height})` : ""}`
      );
    } catch (err) {
      setStatus(
        `CAM ${slot + 1} error: ${err instanceof Error ? err.message : "Camera busy or Windows privacy permission denied"}`
      );
    }
  }

  async function toggleScreenShare() {
    if (screenLive) {
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
      setScreenLive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: false
      });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
        await screenVideoRef.current.play();
      }
      stream.getVideoTracks()[0].onended = () => setScreenLive(false);
      setScreenLive(true);
      setStatus("Screen / Window capture active.");
    } catch {
      setStatus("Screen capture canceled.");
    }
  }

  async function handleConnectNetworkCamera() {
    const trimmed = netUrl.trim();
    if (!trimmed) return;
    setBridgeCmd("");
    setNetInfo("Validating camera stream protocol…");
    try {
      const res = await fetch("/api/live/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed })
      });
      const json = (await res.json()) as {
        protocol?: string;
        embedUrl?: string;
        browserDirect?: boolean;
        ffmpegArgs?: string[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setNetInfo(json.error ?? "Invalid stream URL.");
        setNetMode("off");
        return;
      }
      setNetInfo(json.message ?? "Connected.");
      if (Array.isArray(json.ffmpegArgs)) {
        const quotePowerShell = (value: string) => "'" + value.replace(/'/g, "''") + "'";
        setBridgeCmd("& ffmpeg " + json.ffmpegArgs.map(quotePowerShell).join(" "));
      }

      if (json.browserDirect) {
        if (json.protocol === "webrtc-iframe") {
          setNetEmbedUrl(json.embedUrl || trimmed);
          setNetMode("iframe");
          setScene("net");
        } else if (json.protocol === "mjpeg") {
          setNetEmbedUrl("");
          setNetMode("mjpeg");
          setScene("net");
        } else {
          const proxied = `/api/live/proxy?url=${encodeURIComponent(trimmed)}`;
          setNetEmbedUrl("");
          setNetMode("video");
          if (netVideoRef.current) {
            netVideoRef.current.src = proxied;
            void netVideoRef.current.play().catch(() => {});
          }
          setScene("net");
        }
      } else {
        setNetMode("off");
      }
    } catch {
      setNetInfo("Failed to validate stream URL.");
    }
  }

  function ensureBroadcastBus(ctx: AudioContext) {
    if (!mixDestRef.current) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = compressorThreshold;
      compressor.knee.value = 4;
      compressor.ratio.value = compressorRatio;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.22;
      const masterGainNode = ctx.createGain();
      masterGainNode.gain.value = masterMuted ? 0 : masterGain;
      const highPass = ctx.createBiquadFilter();
      highPass.type = "highpass";
      highPass.frequency.value = highPassEnabled ? 80 : 10;
      highPass.Q.value = 0.707;
      masterGainNode.connect(highPass);
      highPass.connect(compressor);
      const monitorGainNode = ctx.createGain();
      monitorGainNode.gain.value = monitorEnabled ? 0.65 : 0;
      compressor.connect(monitorGainNode);
      monitorGainNode.connect(ctx.destination);
      const destination = ctx.createMediaStreamDestination();
      compressor.connect(destination);
      // Continuous ultra-quiet non-DC stereo carrier (-86 dB at 200 Hz, connected directly to
      // broadcast destination so neither master mute nor the 80 Hz HPF can silence the audio clock).
      // Guarantees YouTube, Facebook, Twitch & Instagram always receive valid 48 kHz AAC packets.
      try {
        const carrier = ctx.createOscillator();
        carrier.type = "sine";
        carrier.frequency.value = 200;
        const carrierGain = ctx.createGain();
        carrierGain.gain.value = 0.00005;
        carrier.connect(carrierGain);
        carrierGain.connect(destination);
        carrier.start();
      } catch {
        // ignore if unsupported
      }
      masterGainRef.current = masterGainNode;
      masterCompressorRef.current = compressor;
      masterHighPassRef.current = highPass;
      monitorGainRef.current = monitorGainNode;
      mixDestRef.current = destination;
    }
    return mixDestRef.current;
  }

  async function toggleAuxMic(index: number) {
    const channel = auxChannels[index];
    if (!channel) return;
    if (channel.live) {
      auxStreamRefs.current[index]?.getTracks().forEach(track => track.stop());
      auxStreamRefs.current[index] = null;
      auxGainRefs.current[index]?.disconnect();
      auxPanRefs.current[index]?.disconnect();
      auxAnalyserRefs.current[index]?.disconnect();
      auxGainRefs.current[index] = null;
      auxPanRefs.current[index] = null;
      auxAnalyserRefs.current[index] = null;
      setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, live: false, peak: 0 } : item));
      setStatus(`MIC ${channel.id} disconnected from broadcast bus.`);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: channel.deviceId ? { deviceId: { exact: channel.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } : { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      ensureBroadcastBus(ctx);
      const source = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = channel.muted ? 0 : channel.gain;
      const pan = ctx.createStereoPanner();
      pan.pan.value = channel.pan;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(gain);
      gain.connect(pan);
      pan.connect(analyser);
      pan.connect(masterGainRef.current!);
      auxStreamRefs.current[index] = stream;
      auxGainRefs.current[index] = gain;
      auxPanRefs.current[index] = pan;
      auxAnalyserRefs.current[index] = analyser;
      setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, live: true } : item));
      setStatus(`MIC ${channel.id} live on broadcast audio bus.`);
    } catch (err) {
      setStatus(`MIC ${channel.id} error: ${err instanceof Error ? err.message : "Permission denied"}`);
    }
  }

  useEffect(() => {
    if (masterGainRef.current) masterGainRef.current.gain.value = masterMuted ? 0 : masterGain;
    if (monitorGainRef.current) monitorGainRef.current.gain.value = monitorEnabled ? 0.65 : 0;
    if (masterCompressorRef.current) {
      masterCompressorRef.current.threshold.value = compressorThreshold;
      masterCompressorRef.current.ratio.value = compressorRatio;
    }
    if (masterHighPassRef.current) masterHighPassRef.current.frequency.value = highPassEnabled ? 80 : 10;
  }, [masterGain, masterMuted, monitorEnabled, compressorThreshold, compressorRatio, highPassEnabled]);

  useEffect(() => {
    auxChannels.forEach((channel, index) => {
      if (auxGainRefs.current[index]) auxGainRefs.current[index]!.gain.value = channel.muted ? 0 : channel.gain;
      if (auxPanRefs.current[index]) auxPanRefs.current[index]!.pan.value = channel.pan;
    });
  }, [auxChannels]);

  async function toggleMic() {
    if (micLive) {
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current = null;
      setMicLive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: micId
          ? { deviceId: { exact: micId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
          : { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      micStreamRef.current = stream;
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();

      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = micMuted ? 0 : micGain;
      const pan = ctx.createStereoPanner();
      pan.pan.value = micPan;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ensureBroadcastBus(ctx);

      src.connect(gain);
      gain.connect(pan);
      pan.connect(analyser);
      pan.connect(masterGainRef.current!);

      micGainNodeRef.current = gain;
      micPanNodeRef.current = pan;
      analyserRef.current = analyser;
      setMicLive(true);
      setStatus("Live microphone connected to broadcast audio bus.");
    } catch (err) {
      setStatus(`Microphone error: ${err instanceof Error ? err.message : "Permission denied"}`);
    }
  }

  useEffect(() => {
    if (micGainNodeRef.current) {
      micGainNodeRef.current.gain.value = micMuted ? 0 : micGain;
    }
  }, [micGain, micMuted]);

  useEffect(() => {
    if (micPanNodeRef.current) micPanNodeRef.current.pan.value = micPan;
  }, [micPan]);

  const switchScene = useCallback(
    (next: SceneMode, overrideTransition?: TransitionType) => {
      const mode = overrideTransition ?? transition;
      if (mode === "fade") {
        fadeAlphaRef.current = 0;
        wipeSnapshotRef.current = null;
      } else if (mode === "wipe") {
        const current = programCanvasRef.current;
        if (current) {
          const snapshot = document.createElement("canvas");
          snapshot.width = current.width;
          snapshot.height = current.height;
          const snapshotContext = snapshot.getContext("2d");
          if (snapshotContext) {
            snapshotContext.drawImage(current, 0, 0);
            wipeSnapshotRef.current = snapshot;
            wipeProgressRef.current = 0;
          }
        }
      } else {
        wipeSnapshotRef.current = null;
      }
      setScene(next);
    },
    [transition]
  );

  const takePreviewToProgram = useCallback(
    (overrideTransition?: TransitionType) => {
      const prevPgm = scene;
      switchScene(previewScene, overrideTransition);
      setPreviewScene(prevPgm);
    },
    [previewScene, scene, switchScene]
  );

  const persistScenePresets = useCallback((next: ScenePreset[]) => {
    setScenePresets(next);
    try {
      window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(next));
    } catch {
      setStatus("Unable to save scenes in this browser. Check available local storage.");
    }

    void (async () => {
      try {
        const supabase = createClient();
        const rows = next.map(preset => ({
          id: preset.id,
          owner_id: userId,
          project_id: targetProjectId || null,
          name: preset.name,
          preset
        }));
        if (rows.length) {
          const { error } = await supabase.from("live_scene_presets").upsert(rows, { onConflict: "id" });
          if (error) throw error;
        }
      } catch (error) {
        setStatus(`Scene saved locally; cloud sync unavailable: ${error instanceof Error ? error.message : "DRIX STUDIO Cloud error"}`);
      }
    })();
  }, [targetProjectId, userId]);

  useEffect(() => {
    let active = true;
    let supabaseClient: ReturnType<typeof createClient> | null = null;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    void (async () => {
      let localPresets: ScenePreset[] = [];
      try {
        const cached = window.localStorage.getItem("drix-live-scene-presets");
        if (cached) localPresets = JSON.parse(cached) as ScenePreset[];
      } catch {}

      try {
        const supabase = createClient();
        supabaseClient = supabase;
        const { data, error } = await supabase
          .from("live_scene_presets")
          .select("id,preset")
          .eq("owner_id", userId)
          .order("updated_at", { ascending: true });
        if (error) throw error;
        if (!active) return;
        const cloudPresets = (data ?? []).map(row => row.preset as ScenePreset);
        if (cloudPresets.length) {
          setScenePresets(cloudPresets);
          window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(cloudPresets));
        } else if (localPresets.length) {
          persistScenePresets(localPresets);
        }
        channel = supabase
          .channel(`live-scenes-${userId}`)
          .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "live_scene_presets",
            filter: `owner_id=eq.${userId}`
          }, payload => {
            if (!active) return;
            if (payload.eventType === "DELETE") {
              const deletedId = (payload.old as { id?: string }).id;
              if (deletedId) setScenePresets(current => current.filter(item => item.id !== deletedId));
              return;
            }
            const row = payload.new as { preset?: ScenePreset };
            if (row.preset) {
              setScenePresets(current => {
                const without = current.filter(item => item.id !== row.preset?.id);
                const next = [...without, row.preset as ScenePreset];
                try { window.localStorage.setItem("drix-live-scene-presets", JSON.stringify(next)); } catch {}
                return next;
              });
            }
          })
          .subscribe();
      } catch (error) {
        if (active && localPresets.length) setScenePresets(localPresets);
        if (active) setStatus(`Using local scene presets; cloud sync unavailable: ${error instanceof Error ? error.message : "DRIX STUDIO Cloud error"}`);
      }
    })();
    return () => {
      active = false;
      if (channel && supabaseClient) void supabaseClient.removeChannel(channel);
    };
  }, [persistScenePresets, userId]);

  function saveCurrentScenePreset() {
    const name = scenePresetName.trim();
    if (!name) {
      setStatus("Enter a name before saving this scene.");
      return;
    }
    const preset: ScenePreset = {
      id: crypto.randomUUID(),
      name,
      scene,
      previewScene,
      transition,
      showLowerThird,
      lowerThirdTitle,
      lowerThirdSub,
      graphics
    };
    persistScenePresets([...scenePresets, preset]);
    setSelectedScenePresetId(preset.id);
    setScenePresetName("");
    setStatus(`Scene preset “${name}” saved locally and syncing to your DRIX account.`);
  }

  function loadScenePreset() {
    const preset = scenePresets.find(item => item.id === selectedScenePresetId);
    if (!preset) return;
    setScene(preset.scene);
    setPreviewScene(preset.previewScene);
    setTransition(preset.transition);
    setShowLowerThird(preset.showLowerThird);
    setLowerThirdTitle(preset.lowerThirdTitle);
    setLowerThirdSub(preset.lowerThirdSub);
    if (preset.graphics) {
      setGraphics(preset.graphics);
      setProgramGraphics(preset.graphics);
    }
    setStatus(`Loaded scene preset “${preset.name}”.`);
  }

  async function deleteScenePreset() {
    if (!selectedScenePresetId) return;
    const deletedId = selectedScenePresetId;
    const next = scenePresets.filter(item => item.id !== deletedId);
    persistScenePresets(next);
    setSelectedScenePresetId("");
    try {
      const supabase = createClient();
      const { error } = await supabase.from("live_scene_presets").delete().eq("id", deletedId).eq("owner_id", userId);
      if (error) throw error;
      setStatus("Scene preset deleted and synchronized.");
    } catch {
      setStatus("Scene preset removed locally; cloud deletion could not be confirmed.");
    }
  }

  // DRIX Switcher Hotkeys: 1-8 switch scenes, Shift+1-8 queue Preview, Space = Take Preview -> Program
  useEffect(() => {
    const order: SceneMode[] = ["cam1", "cam2", "cam3", "cam4", "net", "split2", "quad4", "screen_pip"];
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const num = Number(e.key);
      if (num >= 1 && num <= 8) {
        const target = order[num - 1];
        if (e.shiftKey) setPreviewScene(target);
        else switchScene(target);
      } else if (e.code === "Space") {
        e.preventDefault();
        takePreviewToProgram();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchScene, takePreviewToProgram]);

  // 1280×720 30fps Program Compositor + Live Audio Waveform Monitor
  useEffect(() => {
    let raf = 0;
    const waveData = new Uint8Array(256);
    const auxWaveData = [new Uint8Array(256), new Uint8Array(256), new Uint8Array(256)];
    let meterFrame = 0;

    const drawFit = (
      g: CanvasRenderingContext2D,
      src: HTMLVideoElement | HTMLImageElement | null,
      x: number,
      y: number,
      w: number,
      h: number,
      label: string
    ) => {
      g.fillStyle = "#0b0b0b";
      g.fillRect(x, y, w, h);
      const ready =
        src instanceof HTMLVideoElement
          ? src.readyState >= 2 && src.videoWidth > 0
          : src instanceof HTMLImageElement
            ? src.complete && src.naturalWidth > 0
            : false;
      if (src && ready) {
        const sw = src instanceof HTMLVideoElement ? src.videoWidth : src.naturalWidth;
        const sh = src instanceof HTMLVideoElement ? src.videoHeight : src.naturalHeight;
        const scale = Math.max(w / sw, h / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        g.save();
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = "high";
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        g.restore();
      } else {
        g.fillStyle = "#484848";
        g.font = "600 18px monospace";
        g.textAlign = "center";
        g.fillText(`${label} · NO SIGNAL`, x + w / 2, y + h / 2 + 6);
        g.textAlign = "left";
      }
    };

    const loop = () => {
      const canvas = programCanvasRef.current;
      if (canvas) {
        const g = canvas.getContext("2d");
        if (g) {
          const w = canvas.width;
          const h = canvas.height;
          if (fadeAlphaRef.current < 1) {
            fadeAlphaRef.current = Math.min(1, fadeAlphaRef.current + 0.08);
          }
          g.globalAlpha = fadeAlphaRef.current;

          const cur = sceneRef.current;
          const netSrc =
            netModeRef.current === "mjpeg"
              ? netImgRef.current
              : netModeRef.current === "video"
                ? netVideoRef.current
                : null;

          if (cur === "cam1") drawFit(g, camVideoRefs.current[0], 0, 0, w, h, "CAM 1");
          else if (cur === "cam2") drawFit(g, camVideoRefs.current[1], 0, 0, w, h, "CAM 2");
          else if (cur === "cam3") drawFit(g, camVideoRefs.current[2], 0, 0, w, h, "CAM 3");
          else if (cur === "cam4") drawFit(g, camVideoRefs.current[3], 0, 0, w, h, "CAM 4");
          else if (cur === "net") drawFit(g, netSrc, 0, 0, w, h, "NETWORK / IP CAM");
          else if (cur === "split2") {
            drawFit(g, camVideoRefs.current[0], 0, 0, w / 2 - 2, h, "CAM 1");
            drawFit(g, camVideoRefs.current[1], w / 2 + 2, 0, w / 2 - 2, h, "CAM 2");
          } else if (cur === "quad4") {
            drawFit(g, camVideoRefs.current[0], 0, 0, w / 2 - 2, h / 2 - 2, "CAM 1");
            drawFit(g, camVideoRefs.current[1], w / 2 + 2, 0, w / 2 - 2, h / 2 - 2, "CAM 2");
            drawFit(g, camVideoRefs.current[2], 0, h / 2 + 2, w / 2 - 2, h / 2 - 2, "CAM 3");
            drawFit(g, camVideoRefs.current[3] ?? netSrc, w / 2 + 2, h / 2 + 2, w / 2 - 2, h / 2 - 2, "CAM 4");
          } else if (cur === "screen_pip") {
            drawFit(g, screenVideoRef.current, 0, 0, w, h, "SCREEN");
            const pw = w * 0.265625;
            const ph = h * 0.266667;
            const margin = w * 0.01875;
            g.strokeStyle = "#f2f2f2";
            g.lineWidth = Math.max(2, w / 640);
            drawFit(g, camVideoRefs.current[0], w - pw - margin, h - ph - margin, pw, ph, "CAM 1");
            g.strokeRect(w - pw - margin, h - ph - margin, pw, ph);
          }

          g.globalAlpha = 1;

          if (wipeSnapshotRef.current && wipeProgressRef.current < 1) {
            wipeProgressRef.current = Math.min(1, wipeProgressRef.current + 0.055);
            const outgoingWidth = Math.round(w * (1 - wipeProgressRef.current));
            if (outgoingWidth > 0) {
              g.save();
              g.beginPath();
              g.rect(0, 0, outgoingWidth, h);
              g.clip();
              g.drawImage(wipeSnapshotRef.current, 0, 0, w, h);
              g.restore();
            } else {
              wipeSnapshotRef.current = null;
            }
          }

          const customGraphicOnAir = customGraphicProgramRef.current
            ? drawLiveGraphicTemplate(g, customGraphicProgramRef.current, w, h)
            : false;
          if (!customGraphicOnAir && programGraphicsRef.current.enabled) {
            drawBroadcastGraphics(g, programGraphicsRef.current, w, h);
          } else if (!customGraphicOnAir && showLowerThirdRef.current) {
            g.fillStyle = "rgba(10,10,10,0.88)";
            g.fillRect(42, h - 126, 540, 82);
            g.fillStyle = "#f2f2f2";
            g.fillRect(42, h - 126, 4, 82);
            g.font = "600 26px Inter, sans-serif";
            g.fillText(lowerThirdTitleRef.current, 64, h - 88);
            g.fillStyle = "#a8a8a8";
            g.font = "400 17px Inter, sans-serif";
            g.fillText(lowerThirdSubRef.current, 64, h - 58);
          }
        }
      }

      // Independent Preview monitor compositor (never enters the Program recording feed).
      const previewCanvas = previewCanvasRef.current;
      if (previewCanvas) {
        const pg = previewCanvas.getContext("2d");
        if (pg) {
          const pw = previewCanvas.width;
          const ph = previewCanvas.height;
          const cur = previewSceneRef.current;
          const netSrc =
            netModeRef.current === "mjpeg"
              ? netImgRef.current
              : netModeRef.current === "video"
                ? netVideoRef.current
                : null;
          if (cur === "cam1") drawFit(pg, camVideoRefs.current[0], 0, 0, pw, ph, "CAM 1");
          else if (cur === "cam2") drawFit(pg, camVideoRefs.current[1], 0, 0, pw, ph, "CAM 2");
          else if (cur === "cam3") drawFit(pg, camVideoRefs.current[2], 0, 0, pw, ph, "CAM 3");
          else if (cur === "cam4") drawFit(pg, camVideoRefs.current[3], 0, 0, pw, ph, "CAM 4");
          else if (cur === "net") drawFit(pg, netSrc, 0, 0, pw, ph, "NETWORK / IP CAM");
          else if (cur === "split2") {
            drawFit(pg, camVideoRefs.current[0], 0, 0, pw / 2 - 2, ph, "CAM 1");
            drawFit(pg, camVideoRefs.current[1], pw / 2 + 2, 0, pw / 2 - 2, ph, "CAM 2");
          } else if (cur === "quad4") {
            drawFit(pg, camVideoRefs.current[0], 0, 0, pw / 2 - 2, ph / 2 - 2, "CAM 1");
            drawFit(pg, camVideoRefs.current[1], pw / 2 + 2, 0, pw / 2 - 2, ph / 2 - 2, "CAM 2");
            drawFit(pg, camVideoRefs.current[2], 0, ph / 2 + 2, pw / 2 - 2, ph / 2 - 2, "CAM 3");
            drawFit(pg, camVideoRefs.current[3] ?? netSrc, pw / 2 + 2, ph / 2 + 2, pw / 2 - 2, ph / 2 - 2, "CAM 4");
          } else if (cur === "screen_pip") {
            drawFit(pg, screenVideoRef.current, 0, 0, pw, ph, "SCREEN");
            const pipW = 170;
            const pipH = 96;
            drawFit(pg, camVideoRefs.current[0], pw - pipW - 12, ph - pipH - 12, pipW, pipH, "CAM 1");
            pg.strokeStyle = "#f2f2f2";
            pg.lineWidth = 2;
            pg.strokeRect(pw - pipW - 12, ph - pipH - 12, pipW, pipH);
          }
          const customGraphicInPreview = customGraphicPreviewRef.current
            ? drawLiveGraphicTemplate(pg, customGraphicPreviewRef.current, pw, ph)
            : false;
          if (!customGraphicInPreview && graphicsRef.current.enabled) {
            drawBroadcastGraphics(pg, graphicsRef.current, pw, ph);
          } else if (!customGraphicInPreview && showLowerThirdRef.current) {
            pg.fillStyle = "rgba(10,10,10,0.88)";
            pg.fillRect(20, ph - 64, 310, 44);
            pg.fillStyle = "#f2f2f2";
            pg.fillRect(20, ph - 64, 3, 44);
            pg.font = "600 13px Inter, sans-serif";
            pg.fillText(lowerThirdTitleRef.current, 32, ph - 44, 286);
            pg.fillStyle = "#a8a8a8";
            pg.font = "400 9px Inter, sans-serif";
            pg.fillText(lowerThirdSubRef.current, 32, ph - 29, 286);
          }
        }
      }

      // Four-source multiview monitors use the same decoded camera feeds as the switcher.
      multiviewCanvasRefs.current.forEach((monitor, index) => {
        if (!monitor) return;
        const monitorContext = monitor.getContext("2d");
        if (monitorContext) drawFit(monitorContext, camVideoRefs.current[index], 0, 0, monitor.width, monitor.height, `CAM ${index + 1}`);
      });

      // Live audio waveform & peak monitor
      if (analyserRef.current && waveCanvasRef.current) {
        analyserRef.current.getByteTimeDomainData(waveData);
        let maxDev = 0;
        for (let i = 0; i < waveData.length; i++) {
          const d = Math.abs(waveData[i] - 128) / 128;
          if (d > maxDev) maxDev = d;
        }
        setPeakLevel(Math.min(100, Math.round(maxDev * 140)));
        setMicPeakDb(maxDev > 0 ? Math.max(-60, 20 * Math.log10(maxDev)) : -60);
        setClipping(maxDev > 0.94);

        const wc = waveCanvasRef.current;
        const wg = wc.getContext("2d");
        if (wg) {
          wg.fillStyle = "#080808";
          wg.fillRect(0, 0, wc.width, wc.height);
          wg.strokeStyle = maxDev > 0.94 ? "#e5484d" : "#e6e6e6";
          wg.lineWidth = 1.5;
          wg.beginPath();
          for (let i = 0; i < waveData.length; i++) {
            const x = (i / waveData.length) * wc.width;
            const y = (waveData[i] / 255) * wc.height;
            if (i === 0) wg.moveTo(x, y);
            else wg.lineTo(x, y);
          }
          wg.stroke();
        }
      }

      meterFrame++;
      if (meterFrame % 6 === 0) {
        setAuxChannels(prev => prev.map((channel, index) => {
          const analyser = auxAnalyserRefs.current[index];
          if (!analyser) return channel.peak === 0 ? channel : { ...channel, peak: 0 };
          const data = auxWaveData[index];
          analyser.getByteTimeDomainData(data);
          let peak = 0;
          for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] - 128) / 128);
          return { ...channel, peak: Math.min(100, Math.round(peak * 140)) };
        }));
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      setRecording(false);
      return;
    }
    const canvas = programCanvasRef.current;
    if (!canvas) return;

    const stream = canvas.captureStream(recFps);
    if (mixDestRef.current) {
      for (const track of mixDestRef.current.stream.getAudioTracks()) {
        stream.addTrack(track);
      }
    }
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: recBitrateMbps * 1_000_000
    });
    recorderRef.current = rec;
    rec.ondataavailable = e => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedBlob(blob);
      setRecordedUrl(URL.createObjectURL(blob));
      setStatus(`Recording ready (${(blob.size / (1024 * 1024)).toFixed(2)} MB WebM). Download or save to project.`);
    };
    rec.start(500);
    setRecSeconds(0);
    setRecording(true);
    setStatus(`Recording live multi-camera program feed (${canvas.width}×${canvas.height} @ ${recFps}fps · ${recBitrateMbps} Mbps)…`);
    recTimerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
  }

  async function startRtmpOutput(
    isAutomaticRetry = false,
    overrideTargets?: Array<{ id: string; url: string }>
  ) {
    if (!isAutomaticRetry) {
      rtmpAutoReconnectEnabledRef.current = true;
      rtmpReconnectAttemptsRef.current = 0;
      if (rtmpReconnectTimerRef.current) clearTimeout(rtmpReconnectTimerRef.current);
    }
    const targets =
      overrideTargets && overrideTargets.length > 0
        ? overrideTargets
        : [
            { id: "primary", url: rtmpOutputUrl.trim() },
            { id: "secondary", url: rtmpOutputUrl2.trim() },
            { id: "tertiary", url: rtmpOutputUrl3.trim() }
          ].filter(item => item.url);
    if (targets.length < 1 || targets.length > 3 || targets.some(item => !/^rtmps?:\/\//i.test(item.url) || /[\s]/.test(item.url))) {
      setStatus("Connect a YouTube, Facebook, Instagram, Twitch, or TikTok account first (or enter a custom server under Advanced).");
      return;
    }
    const desktop = (window as Window & {
      drixDesktop?: {
        startRtmpDestinations?: (items: { id: string; url: string }[], options?: { preset?: BroadcastEncoderPreset }) => Promise<{ ok: boolean; error?: string; started?: string[]; failed?: { id: string; error: string }[] }>;
        writeRtmpDestinationChunk?: (chunk: ArrayBuffer) => void;
        stopRtmpDestinations?: () => Promise<{ ok: boolean }>;
        startRtmpOutput?: (url: string, options?: { preset?: BroadcastEncoderPreset }) => Promise<{ ok: boolean; error?: string }>;
        writeRtmpChunk?: (chunk: ArrayBuffer) => void;
        stopRtmpOutput?: () => Promise<{ ok: boolean }>;
        onRtmpStatus?: (callback: (event: { state: string; detail: string; at?: number } | string) => void) => () => void;
      };
    }).drixDesktop;
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    setRtmpOutputStarting(true);
    setRtmpDestinationStatuses({});

    // Ensure continuous 48 kHz broadcast audio bus exists even if no mic is connected yet
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      ensureBroadcastBus(ctx);
    } catch {
      // proceed — server relay also attaches silent audio safety fallback
    }

    const useDesktopBridge = Boolean(desktop?.startRtmpDestinations || desktop?.startRtmpOutput);
    const profile = resolveBroadcastEncoderProfile(encoderPreset);

    try {
      if (useDesktopBridge && desktop) {
        const result: { ok: boolean; error?: string; failed?: { id: string; error: string }[] } = desktop.startRtmpDestinations
          ? await desktop.startRtmpDestinations(targets, { preset: encoderPreset })
          : targets.length === 1 && desktop.startRtmpOutput
            ? await desktop.startRtmpOutput(targets[0].url, { preset: encoderPreset })
            : { ok: false, error: "This desktop build does not support multiple destinations." };
        if (!result.ok) throw new Error(result.error || "Could not start an RTMP destination.");
        if (result.failed?.length) {
          setRtmpDestinationStatuses(current => {
            const updated = { ...current };
            result.failed?.forEach(item => { updated[item.id] = { state: "error", detail: item.error }; });
            return updated;
          });
        }
      } else {
        // Seamless Browser Live Streaming via DRIX Server FFmpeg RTMP Relay!
        const hasAudioTrack = Boolean(mixDestRef.current && mixDestRef.current.stream.getAudioTracks().length > 0);
        const startRes = await fetch("/api/live/rtmp", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ destinations: targets, preset: encoderPreset, hasAudioTrack })
        });
        const startJson = (await startRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          ingestToken?: string;
          failed?: Array<{ id: string; error: string }>;
          session?: { sessionId: string; destinations: Array<{ id: string; state: string; detail: string; fps: number; bitrateKbps: number }>; uptimeSec: number };
        };
        if (!startRes.ok || !startJson.ok || !startJson.session?.sessionId) {
          throw new Error(startJson.error || "Could not start live broadcast relay.");
        }
        webRtmpAbortedRef.current = false;
        webRtmpSessionIdRef.current = startJson.session.sessionId;
        webRtmpTokenRef.current = startJson.ingestToken || null;
        if (startJson.failed?.length) {
          setRtmpDestinationStatuses(current => {
            const updated = { ...current };
            startJson.failed?.forEach(item => { updated[item.id] = { state: "error", detail: item.error }; });
            return updated;
          });
        }
      }

      const stream = canvas.captureStream(profile.fps);
      if (mixDestRef.current) {
        mixDestRef.current.stream.getAudioTracks().forEach(track => stream.addTrack(track.clone()));
      }
      // Prefer VP8+Opus first: most reliable Chromium MediaRecorder -> FFmpeg matroska live stream
      const mimeCandidates = [
        "video/webm;codecs=vp8,opus",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=h264,opus",
        "video/webm"
      ];
      const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || "video/webm";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: profile.captureBitrate,
        audioBitsPerSecond: 192_000
      });
      rtmpWriteQueueRef.current = Promise.resolve();
      recorder.ondataavailable = event => {
        if (!event.data.size) return;
        if (!useDesktopBridge && (webRtmpAbortedRef.current || !webRtmpSessionIdRef.current)) return;
        rtmpWriteQueueRef.current = rtmpWriteQueueRef.current.then(async () => {
          if (!useDesktopBridge && (webRtmpAbortedRef.current || !webRtmpSessionIdRef.current)) return;
          const chunk = await event.data.arrayBuffer();
          if (useDesktopBridge && desktop) {
            if (desktop.writeRtmpDestinationChunk) desktop.writeRtmpDestinationChunk(chunk);
            else desktop.writeRtmpChunk?.(chunk);
          } else if (webRtmpSessionIdRef.current && !webRtmpAbortedRef.current) {
            const sid = webRtmpSessionIdRef.current;
            const token = webRtmpTokenRef.current;
            const headers: Record<string, string> = { "Content-Type": "application/octet-stream" };
            if (token) headers["X-Drix-Stream-Token"] = token;
            const putRes = await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
              method: "PUT",
              credentials: "same-origin",
              headers,
              body: chunk
            });
            const putJson = (await putRes.json().catch(() => ({}))) as {
              ok?: boolean;
              error?: string;
              session?: {
                active: boolean;
                uptimeSec: number;
                destinations: Array<{ id: string; state: string; detail: string; fps: number; bitrateKbps: number }>;
              };
            };
            if (putJson.session) {
              const statusMap: Record<string, { state: string; detail: string }> = {};
              let bestFps = 0;
              let bestKbps = 0;
              let anyPublishing = false;
              for (const d of putJson.session.destinations) {
                statusMap[d.id] = { state: d.state, detail: d.detail };
                if (d.state === "publishing") anyPublishing = true;
                bestFps = Math.max(bestFps, d.fps || 0);
                bestKbps = Math.max(bestKbps, d.bitrateKbps || 0);
              }
              setRtmpDestinationStatuses(statusMap);
              setLiveTelemetry({
                fps: bestFps,
                bitrateKbps: bestKbps,
                uptimeSec: putJson.session.uptimeSec,
                transport: "web"
              });
              if (anyPublishing) {
                setRtmpConnectionState("publishing");
                setRtmpConnectionDetail(`LIVE · ${profile.width}×${profile.height} · ${bestFps || profile.fps} fps · ${bestKbps || Math.round(profile.captureBitrate / 1000)} kbps`);
              }
            }
            if (!putRes.ok || !putJson.ok) {
              // Immediately abort all queued chunks so the browser never spams repeated 401/409 requests
              webRtmpAbortedRef.current = true;
              webRtmpSessionIdRef.current = null;
              webRtmpTokenRef.current = null;
              const errMsg = putJson.error || (putRes.status === 401 ? "Session expired — please sign in again." : "Live broadcast connection dropped.");
              if (
                putRes.status === 401 ||
                /401|403|unauthorized|invalid|rejected|stream key|error opening output|connection refused/i.test(errMsg)
              ) {
                rtmpAutoReconnectEnabledRef.current = false;
              }
              throw new Error(errMsg);
            }
          }
        }).catch(error => {
          const msg = error instanceof Error ? error.message : "Unable to forward media chunk";
          webRtmpAbortedRef.current = true;
          webRtmpSessionIdRef.current = null;
          webRtmpTokenRef.current = null;
          setRtmpConnectionState("error");
          setStatus(`Live stream alert: ${msg}`);
          setRtmpConnectionDetail(msg);
          if (!useDesktopBridge && rtmpRecorderRef.current?.state === "recording") {
            try {
              rtmpRecorderRef.current.stop();
            } catch {
              // ignore
            }
          }
        });
      };
      recorder.onstop = () => {
        if (webRtmpPollTimerRef.current) {
          clearInterval(webRtmpPollTimerRef.current);
          webRtmpPollTimerRef.current = null;
        }
        const hadAbortError = webRtmpAbortedRef.current;
        void rtmpWriteQueueRef.current.finally(async () => {
          const finishedRecorder = rtmpRecorderRef.current;
          finishedRecorder?.stream.getTracks().forEach(track => track.stop());
          rtmpRecorderRef.current = null;
          if (useDesktopBridge && desktop) {
            if (desktop.stopRtmpDestinations) await desktop.stopRtmpDestinations();
            else await desktop.stopRtmpOutput?.();
          } else if (webRtmpSessionIdRef.current) {
            const sid = webRtmpSessionIdRef.current;
            const token = webRtmpTokenRef.current;
            webRtmpSessionIdRef.current = null;
            webRtmpTokenRef.current = null;
            const headers: Record<string, string> = {};
            if (token) headers["X-Drix-Stream-Token"] = token;
            await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
              method: "DELETE",
              credentials: "same-origin",
              headers
            }).catch(() => {});
          }
          setRtmpOutputLive(false);
          setLiveTelemetry({ fps: 0, bitrateKbps: 0, uptimeSec: 0, transport: null });
          if (rtmpAutoReconnectEnabledRef.current) {
            scheduleRtmpReconnect("Live broadcast stream disconnected.");
          } else if (!hadAbortError) {
            setRtmpConnectionState("standby");
            setStatus("Live broadcast stopped cleanly.");
          }
        });
      };
      rtmpRecorderRef.current = recorder;
      recorder.start(500);
      setRtmpOutputLive(true);
      setRtmpConnectionState("connecting");
      setLiveTelemetry({ fps: profile.fps, bitrateKbps: Math.round(profile.captureBitrate / 1000), uptimeSec: 0, transport: useDesktopBridge ? "desktop" : "web" });
      setRtmpConnectionDetail(`Starting ${profile.label} (${profile.videoBitrate}) broadcast…`);
      setStatus(`Going LIVE (${profile.label} · ${targets.length} channel${targets.length > 1 ? "s" : ""})…`);
    } catch (error) {
      if (useDesktopBridge && desktop) {
        if (desktop.stopRtmpDestinations) await desktop.stopRtmpDestinations();
        else await desktop.stopRtmpOutput?.();
      } else if (webRtmpSessionIdRef.current) {
        const sid = webRtmpSessionIdRef.current;
        const token = webRtmpTokenRef.current;
        webRtmpSessionIdRef.current = null;
        webRtmpTokenRef.current = null;
        const headers: Record<string, string> = {};
        if (token) headers["X-Drix-Stream-Token"] = token;
        await fetch(`/api/live/rtmp?sessionId=${encodeURIComponent(sid)}`, {
          method: "DELETE",
          credentials: "same-origin",
          headers
        }).catch(() => {});
      }
      const message = error instanceof Error ? error.message : "Unknown error";
      setRtmpConnectionState("error");
      setRtmpConnectionDetail(message);
      setStatus(`Go Live failed: ${message}`);
      if (rtmpAutoReconnectEnabledRef.current) scheduleRtmpReconnect(message);
    } finally {
      setRtmpOutputStarting(false);
    }
  }

  function scheduleRtmpReconnect(reason: string) {
    if (!rtmpAutoReconnectEnabledRef.current || rtmpReconnectTimerRef.current) return;
    const attempt = rtmpReconnectAttemptsRef.current + 1;
    if (attempt > 6) {
      rtmpAutoReconnectEnabledRef.current = false;
      setRtmpConnectionState("disconnected");
      setRtmpConnectionDetail("Automatic recovery stopped after six attempts. Check the ingest URL and network, then restart manually.");
      setStatus("RTMP automatic reconnection stopped after six attempts.");
      return;
    }
    rtmpReconnectAttemptsRef.current = attempt;
    const delayMs = Math.min(30000, 1000 * (2 ** (attempt - 1)));
    setRtmpConnectionState("reconnecting");
    setRtmpConnectionDetail(`Retry ${attempt}/6 in ${Math.ceil(delayMs / 1000)}s · ${reason}`);
    setStatus(`RTMP reconnecting in ${Math.ceil(delayMs / 1000)} seconds (attempt ${attempt}/6)…`);
    rtmpReconnectTimerRef.current = setTimeout(() => {
      rtmpReconnectTimerRef.current = null;
      if (rtmpAutoReconnectEnabledRef.current) void startRtmpOutput(true);
    }, delayMs);
  }

  rtmpReconnectHandlerRef.current = () => {
    if (rtmpAutoReconnectEnabledRef.current) {
      scheduleRtmpReconnect("Publisher connection was lost.");
    }
  };

  function stopRtmpOutput() {
    rtmpAutoReconnectEnabledRef.current = false;
    if (rtmpReconnectTimerRef.current) {
      clearTimeout(rtmpReconnectTimerRef.current);
      rtmpReconnectTimerRef.current = null;
    }
    rtmpReconnectAttemptsRef.current = 0;
    if (rtmpRecorderRef.current?.state === "recording") {
      rtmpRecorderRef.current.stop();
    }
  }

  async function startNdiOutput() {
    const name = ndiSourceName.trim();
    if (!name || name.length > 253) {
      setStatus("Enter an NDI source name up to 253 characters.");
      return;
    }
    const desktop = (window as Window & {
      drixDesktop?: {
        startNdiOutput: (sourceName: string) => Promise<{ ok: boolean; error?: string }>;
      };
    }).drixDesktop;
    if (!desktop?.startNdiOutput) {
      setStatus("NDI output requires DRIX STUDIO Desktop.");
      return;
    }
    setNdiOutputStarting(true);
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AC();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      ensureBroadcastBus(ctx);
      const result = await desktop.startNdiOutput(name);
      if (!result.ok) throw new Error(result.error || "Could not start the NDI sender.");
      setNdiOutputLive(true);
      setStatus(`NDI source “${name}” is publishing Program video and the post-master stereo broadcast mix.`);
    } catch (error) {
      setNdiOutputLive(false);
      setStatus(`NDI start failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setNdiOutputStarting(false);
    }
  }

  async function stopNdiOutput() {
    const desktop = (window as Window & {
      drixDesktop?: { stopNdiOutput?: () => Promise<{ ok: boolean }> };
    }).drixDesktop;
    await desktop?.stopNdiOutput?.();
    setNdiOutputLive(false);
    setStatus("NDI output stopped.");
  }

  async function handleSaveRecordingToProject() {
    if (!recordedBlob || !targetProjectId) return;
    setSavingToProject(true);
    setStatus("Uploading live recording to DRIX STUDIO Media Library…");
    try {
      const supabase = createClient();
      const filename = `drix-live-${Date.now()}.webm`;
      const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${filename}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, recordedBlob, { contentType: "video/webm", upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase.from("media_assets").insert({
        project_id: targetProjectId,
        uploaded_by: userId,
        bucket_id: "project-media",
        object_path: objectPath,
        original_filename: filename,
        media_type: "video",
        mime_type: "video/webm",
        size_bytes: recordedBlob.size,
        metadata: { folder: "Live Recordings" }
      });
      if (dbErr) throw new Error(dbErr.message);
      setStatus(`Saved ${filename} to your project Media Library.`);
    } catch (err) {
      setStatus(`Upload failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setSavingToProject(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Active offscreen-decoded live video/MJPEG sources (never display:none so browsers decode frames) */}
      <div className="pointer-events-none fixed left-0 top-0 h-1 w-1 overflow-hidden opacity-0">
        {[0, 1, 2, 3].map(i => (
          <video
            key={i}
            ref={el => {
              camVideoRefs.current[i] = el;
            }}
            playsInline
            muted
          />
        ))}
        <video ref={screenVideoRef} playsInline muted />
        <video ref={netVideoRef} crossOrigin="anonymous" playsInline muted />
        {netMode === "mjpeg" && netUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={netImgRef}
            src={`/api/live/proxy?url=${encodeURIComponent(netUrl.trim())}`}
            alt="Network camera"
            crossOrigin="anonymous"
          />
        )}
      </div>

      {/* BROADCAST CONTROL BAR */}
      <div className="studio-toolbar flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2e3645] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-[#374053] bg-[#1d222b] px-2.5 py-1 text-[12px] font-medium text-white">
            <Radio className={`h-3.5 w-3.5 ${rtmpOutputLive || recording ? "text-[#ef4444]" : "text-[#8b949e]"}`} />
            {rtmpOutputLive
              ? `ON AIR · ${formatDuration(liveTelemetry.uptimeSec)} · ${liveTelemetry.fps || resolveBroadcastEncoderProfile(encoderPreset).fps}fps`
              : recording
                ? `Recording ${formatDuration(recSeconds)}`
                : "Live Studio · Ready"}
          </span>
          <select
            value={encoderPreset}
            onChange={e => setEncoderPreset(e.target.value as BroadcastEncoderPreset)}
            disabled={rtmpOutputLive || rtmpOutputStarting || recording || ndiOutputLive || ndiOutputStarting}
            aria-label="Live Broadcast Quality"
            className="h-8 rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px] text-[#e0e0e0]"
          >
            {Object.values(BROADCAST_ENCODER_PROFILES).map(p => (
              <option key={p.id} value={p.id}>
                {p.label} · {p.videoBitrate}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={toggleRecording}
            className={`inline-flex h-8 items-center gap-1.5 rounded px-3.5 text-[12px] font-medium cursor-pointer ${
              recording
                ? "bg-[#e5484d] text-white"
                : "bg-[#b83b44] text-white hover:bg-[#ca4a53]"
            }`}
          >
            {recording ? <Square className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5 fill-current" />}
            {recording ? "Stop Recording" : "Start Live Recording"}
          </button>
          <button
            type="button"
            onClick={() => void scanDevices(true)}
            className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-[11.5px] text-[#dcdcdc] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Scan Cameras & Mics
          </button>
          <select
            value={recFps}
            onChange={e => setRecFps(Number(e.target.value) as 30 | 60)}
            disabled={recording}
            aria-label="Recording FPS"
            className="h-8 rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px] text-[#e0e0e0]"
          >
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
          <select
            value={recBitrateMbps}
            onChange={e => setRecBitrateMbps(Number(e.target.value) as 4 | 8 | 14)}
            disabled={recording}
            aria-label="Recording Bitrate"
            className="h-8 rounded border border-[#343d4f] bg-[#11141a] px-2 font-mono text-[11px] text-[#e0e0e0]"
          >
            <option value={4}>4 Mbps</option>
            <option value={8}>8 Mbps HD</option>
            <option value={14}>14 Mbps Studio</option>
          </select>
        </div>

        <span className="truncate text-[11.5px] text-[#8a8a8a]">{status}</span>
      </div>

      <div className="studio-panel space-y-2 rounded-lg border border-[#2e3645] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbd5e1]">
            <Radio className="h-3.5 w-3.5" /> NDI® Program Video Output
            <span className={`rounded px-1.5 py-0.5 text-[9px] ${ndiOutputLive ? "bg-[#173b2c] text-[#8fd9b2]" : "bg-[#252b35] text-[#8b96a8]"}`}>{ndiOutputLive ? "ON AIR" : "STANDBY"}</span>
          </div>
          <span className="text-[9px] text-[#788497]">Desktop · Windows x64 · SDK helper</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={ndiSourceName}
            onChange={e => setNdiSourceName(e.target.value)}
            disabled={ndiOutputLive || ndiOutputStarting}
            maxLength={253}
            placeholder="DRIX STUDIO Program"
            aria-label="NDI source name"
            className="h-9 min-w-0 flex-1 rounded border border-[#343d4f] bg-[#10141b] px-3 text-[11px] text-white"
          />
          {ndiOutputLive ? (
            <button type="button" onClick={() => void stopNdiOutput()} className="h-9 rounded bg-[#8f343a] px-4 text-[11px] font-semibold text-white">Stop NDI</button>
          ) : (
            <button type="button" onClick={() => void startNdiOutput()} disabled={ndiOutputStarting} className="h-9 rounded bg-[#285f4c] px-4 text-[11px] font-semibold text-white disabled:opacity-50">{ndiOutputStarting ? "Starting…" : "Start NDI Output"}</button>
          )}
        </div>
        <p className="text-[9px] leading-relaxed text-[#7f8b9e]">Sends the 720p Program canvas (up to 15 fps) and post-master stereo broadcast audio as one discoverable NDI High Bandwidth source. Audio is forwarded in short 32-bit float blocks. Native helper and matching official NDI SDK runtime are required (Windows x64, macOS x64/arm64, Linux x64). <a href="https://ndi.video/for-developers/ndi-sdk/" target="_blank" rel="noreferrer" className="text-[#9ab9df] underline">NDI SDK information</a>.</p>
        <p className="text-[9px] text-[#7f8b9e]">NDI® is a registered trademark of Vizrt NDI AB.</p>
      </div>

      {/* OBS-STYLE 1-CLICK ACCOUNT CONNECT & GO LIVE DECK */}
      <div className="rounded-lg border border-[#242424] bg-[#0a0a0a] p-4 space-y-3">
        <SocialConnectPanel
          mode="live"
          returnTo="/live"
          isStreaming={rtmpOutputLive || rtmpConnectionState === "reconnecting"}
          startingStream={rtmpOutputStarting}
          onStopStream={stopRtmpOutput}
          onStartConnectedStream={async (targets: ActiveLiveTarget[]) => {
            // Sync resolved stream targets cleanly behind the scenes and start broadcasting immediately
            setRtmpOutputUrl(targets[0]?.ingestUrl ?? "");
            setRtmpOutputUrl2(targets[1]?.ingestUrl ?? "");
            setRtmpOutputUrl3(targets[2]?.ingestUrl ?? "");
            const mapped = targets.slice(0, 3).map((t, idx) => ({
              id: idx === 0 ? "primary" : idx === 1 ? "secondary" : "tertiary",
              url: t.ingestUrl
            }));
            await startRtmpOutput(false, mapped);
          }}
        />

        {/* Collapsible Advanced Custom Server & Encoder Drawer (keeps pro controls intact without clutter) */}
        <div className="border-t border-[#1d1d1d] pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAdvancedRtmp(v => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9c9c9c] hover:text-white cursor-pointer"
            >
              {showAdvancedRtmp ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              <span>Advanced: Stream Quality &amp; Custom Server</span>
              <span className={`ml-1 rounded px-1.5 py-0.5 text-[9px] font-semibold ${rtmpConnectionState === "publishing" ? "bg-[#0d2e1f] text-[#4ade80]" : rtmpConnectionState === "disconnected" || rtmpConnectionState === "error" || rtmpConnectionState === "connection-error" ? "bg-[#2e0e13] text-[#fca5a5]" : "bg-[#171717] text-[#a3a3a3]"}`}>
                {rtmpConnectionState === "publishing" ? "LIVE" : rtmpConnectionState.toUpperCase()}
              </span>
            </button>
            <a href="/live/events" className="rounded border border-[#282828] bg-[#121212] px-2.5 py-1 text-[10px] text-[#d4d4d4] hover:border-[#444444] hover:text-white">
              Broadcast Calendar
            </a>
          </div>

          {rtmpConnectionDetail ? <p className="mt-1.5 text-[10px] leading-relaxed text-[#8d8d8d]">{rtmpConnectionDetail}</p> : null}

          {showAdvancedRtmp && (
            <div className="mt-3 space-y-2.5 rounded-[5px] border border-[#1f1f1f] bg-[#050505] p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr]">
                <label className="space-y-1 text-[10px] text-[#969696]">Stream Quality Profile
                  <select value={encoderPreset} onChange={event => setEncoderPreset(event.target.value as BroadcastEncoderPreset)} disabled={rtmpOutputLive || rtmpOutputStarting || recording || ndiOutputLive || ndiOutputStarting} className="h-8 w-full rounded border border-[#2a2a2a] bg-[#0d0d0d] px-2 text-[11px] text-white">
                    {Object.values(BROADCAST_ENCODER_PROFILES).map(profile => <option key={profile.id} value={profile.id}>{profile.label} · {profile.videoBitrate} video</option>)}
                  </select>
                </label>
                <div className="rounded border border-[#222222] bg-[#0b0b0b] px-2.5 py-2 text-[10px] leading-relaxed text-[#969696]">
                  Output: {resolveBroadcastEncoderProfile(encoderPreset).width}×{resolveBroadcastEncoderProfile(encoderPreset).height} · {resolveBroadcastEncoderProfile(encoderPreset).fps} fps · AAC {resolveBroadcastEncoderProfile(encoderPreset).audioBitrate}
                  <span className="mt-0.5 block text-[#d4a44e]">1080p60 depends on camera, GPU and upload speed.</span>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={rtmpOutputUrl}
                  onChange={e => setRtmpOutputUrl(e.target.value)}
                  disabled={rtmpOutputLive || rtmpOutputStarting}
                  placeholder="Custom server URL (rtmps://...)"
                  aria-label="Custom stream server URL"
                  className="h-8 min-w-0 flex-1 rounded border border-[#2a2a2a] bg-[#0d0d0d] px-2.5 text-[11px] text-white"
                />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <input type="password" autoComplete="off" spellCheck={false} value={rtmpOutputUrl2} onChange={e => setRtmpOutputUrl2(e.target.value)} disabled={rtmpOutputLive || rtmpOutputStarting} placeholder="Destination 2 (optional custom URL)" aria-label="Second custom destination URL" className="h-8 min-w-0 w-full rounded border border-[#2a2a2a] bg-[#0d0d0d] px-2.5 text-[10.5px] text-white" />
                  <input type="password" autoComplete="off" spellCheck={false} value={rtmpOutputUrl3} onChange={e => setRtmpOutputUrl3(e.target.value)} disabled={rtmpOutputLive || rtmpOutputStarting} placeholder="Destination 3 (optional custom URL)" aria-label="Third custom destination URL" className="h-8 min-w-0 w-full rounded border border-[#2a2a2a] bg-[#0d0d0d] px-2.5 text-[10.5px] text-white" />
                </div>
                {rtmpOutputLive || rtmpConnectionState === "reconnecting" ? (
                  <button type="button" onClick={stopRtmpOutput} className="h-8 rounded bg-[#8f343a] px-3.5 text-[11px] font-semibold text-white cursor-pointer">Stop</button>
                ) : (
                  <button type="button" onClick={() => void startRtmpOutput()} disabled={rtmpOutputStarting} className="h-8 rounded bg-[#1f4d3b] px-3.5 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer">{rtmpOutputStarting ? "Starting…" : "Start Custom"}</button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">{["primary", "secondary", "tertiary"].map((id, index) => {
                const url = index === 0 ? rtmpOutputUrl : index === 1 ? rtmpOutputUrl2 : rtmpOutputUrl3;
                if (index > 0 && !url.trim()) return null;
                const state = rtmpDestinationStatuses[id]?.state ?? "standby";
                return <span key={id} className="rounded border border-[#242424] bg-[#101010] px-2 py-0.5 text-[9px] text-[#a3a3a3]">DEST {index + 1} · {state.toUpperCase()}</span>;
              })}</div>
            </div>
          )}
        </div>
      </div>

      {/* MAIN BROADCAST SWITCHER LAYOUT */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_370px]">
        {/* LEFT: PROGRAM MONITOR + SCENE BUS + LOWER THIRD */}
        <div className="space-y-4">
          <div className="studio-panel overflow-hidden rounded-lg border border-[#2e3645]">
            <div className="studio-toolbar flex items-center justify-between border-b border-[#2a313f] px-3.5 py-2">
              <div className="flex items-center gap-2 text-[12px] font-medium text-white">
                <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                Program Output
              </div>
              <div className="flex items-center gap-1.5 text-[11.5px]">
                <span className="text-[#8a95a8]">Transition</span>
                {(["cut", "fade", "wipe"] as TransitionType[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTransition(t)}
                    className={`rounded px-2 py-0.5 capitalize cursor-pointer ${
                      transition === t
                        ? "bg-[#b83b44] font-medium text-white hover:bg-[#ca4a53]"
                        : "border border-[#343d4f] bg-[#202530] text-[#98a2b3]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-well grid grid-cols-1 gap-3 p-3 md:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8fd9b2]">
                  <span>Preview · PVW</span>
                  <span className="font-mono">{previewScene.toUpperCase()}</span>
                </div>
                <div className="relative aspect-video w-full overflow-hidden rounded border border-[#286346] bg-black">
                  <canvas ref={previewCanvasRef} width={640} height={360} className="h-full w-full" />
                </div>
                <p className="text-[9px] text-[#7f8b9e]">Queued source · not on air until taken.</p>
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ef777c]">
                  <span>Program · PGM</span>
                  <span className="font-mono">{scene.toUpperCase()}</span>
                </div>
                <div className="relative aspect-video w-full overflow-hidden rounded border border-[#71383c] bg-black">
                  <canvas ref={programCanvasRef} width={resolveBroadcastEncoderProfile(encoderPreset).width} height={resolveBroadcastEncoderProfile(encoderPreset).height} className="h-full w-full" />
                  {netMode === "iframe" && netEmbedUrl && scene === "net" && (
                    <iframe
                      src={netEmbedUrl}
                      title="VDO.Ninja Remote Camera"
                      allow="camera; microphone; autoplay; fullscreen; display-capture"
                      className="absolute inset-0 h-full w-full border-0 bg-black"
                    />
                  )}
                </div>
                <p className="text-[9px] text-[#7f8b9e]">On-air source · captured by the recording pipeline.</p>
              </div>
            </div>

            {/* DRIX Switcher PVW / PGM Bus + Take Controls */}
            <div className="space-y-2.5 border-t border-[#2a313f] bg-[#1b2028] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#8a95a8]">
                  DRIX Switcher · Keys 1–8 · Space to Take
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[#22c55e]">Preview: {previewScene.toUpperCase()}</span>
                  <span className="text-[#ef4444]">Program: {scene.toUpperCase()}</span>
                  <button
                    type="button"
                    onClick={() => takePreviewToProgram("cut")}
                    className="h-7 rounded bg-[#b83b44] px-3 text-[11.5px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
                  >
                    Cut Take
                  </button>
                  <button
                    type="button"
                    onClick={() => takePreviewToProgram("fade")}
                    className="studio-keycap h-7 rounded px-3 text-[11.5px] font-medium text-white cursor-pointer"
                  >
                    Auto Fade
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 rounded border border-[#303949] bg-[#151a22] p-2 sm:grid-cols-[1fr_auto_auto]">
                <div className="flex min-w-0 gap-1.5">
                  <input
                    value={scenePresetName}
                    onChange={e => setScenePresetName(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") saveCurrentScenePreset(); }}
                    placeholder="Name this scene preset…"
                    aria-label="Scene preset name"
                    className="h-8 min-w-0 flex-1 rounded border border-[#343d4f] bg-[#0e1218] px-2 text-[10px] text-white"
                  />
                  <button type="button" onClick={saveCurrentScenePreset} className="h-8 rounded bg-[#285f4c] px-3 text-[10px] font-semibold text-white">Save Scene</button>
                </div>
                <select
                  value={selectedScenePresetId}
                  onChange={e => setSelectedScenePresetId(e.target.value)}
                  aria-label="Saved scene presets"
                  className="h-8 min-w-0 rounded border border-[#343d4f] bg-[#0e1218] px-2 text-[10px] text-white"
                >
                  <option value="">Saved scenes ({scenePresets.length})</option>
                  {scenePresets.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <button type="button" onClick={loadScenePreset} disabled={!selectedScenePresetId} className="h-8 rounded border border-[#394457] px-3 text-[10px] font-semibold text-[#dce2eb] disabled:opacity-30">Load</button>
                  <button type="button" onClick={deleteScenePreset} disabled={!selectedScenePresetId} className="h-8 rounded border border-[#71383c] px-3 text-[10px] font-semibold text-[#ef9a9e] disabled:opacity-30">Delete</button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {(
                  [
                    ["cam1", "1 · CAM 1"],
                    ["cam2", "2 · CAM 2"],
                    ["cam3", "3 · CAM 3"],
                    ["cam4", "4 · CAM 4"],
                    ["net", "5 · IP/NET"],
                    ["split2", "6 · 2-UP"],
                    ["quad4", "7 · 4-QUAD"],
                    ["screen_pip", "8 · SCR+PIP"]
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchScene(id)}
                    onContextMenu={e => {
                      e.preventDefault();
                      setPreviewScene(id);
                    }}
                    title="Click to cut live (PGM) · Right-click or Shift+1–8 to queue Preview (PVW)"
                    className={`h-9 rounded font-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
                      scene === id
                        ? "border border-[#e5484d] bg-[#e5484d] text-white"
                        : previewScene === id
                          ? "border border-[#30a46c] bg-[#12261c] text-[#8fd9b2]"
                          : "studio-keycap text-[#d0d0d0]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <section className="studio-panel space-y-3 rounded-lg border border-[#2e3645] p-3.5">
            <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
              <div><h3 className="text-[12px] font-semibold text-white">Camera Multiview</h3><p className="mt-0.5 text-[9px] text-[#8490a3]">Four live source monitors · green preview tally · red program tally</p></div>
              <span className="font-mono text-[9px] text-[#8b96a8]">{camLive.filter(Boolean).length}/4 SOURCES LIVE</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([0, 1, 2, 3] as CamSlotIndex[]).map(index => {
                const source = (["cam1", "cam2", "cam3", "cam4"] as SceneMode[])[index];
                const onProgram = scene === source;
                const onPreview = previewScene === source;
                return (
                  <div key={index} className={"overflow-hidden rounded border " + (onProgram ? "border-[#e5484d]" : onPreview ? "border-[#30a46c]" : "border-[#303949]") + " bg-[#0b0f14]"}>
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <span className="font-mono text-[9px] font-bold text-[#dce2eb]">CAM {index + 1}</span>
                      <span className={"font-mono text-[8px] font-bold " + (onProgram ? "text-[#ef777c]" : onPreview ? "text-[#8fd9b2]" : camLive[index] ? "text-[#9aa6b8]" : "text-[#596273]")}>{onProgram ? "PROGRAM" : onPreview ? "PREVIEW" : camLive[index] ? "READY" : "NO SIGNAL"}</span>
                    </div>
                    <canvas ref={element => { multiviewCanvasRefs.current[index] = element; }} width={320} height={180} className="block aspect-video w-full bg-black" />
                    <div className="flex gap-1 p-1.5">
                      <button type="button" onClick={() => switchScene(source)} className="h-6 flex-1 rounded bg-[#8f343a] text-[9px] font-semibold text-white">CUT TO PGM</button>
                      <button type="button" onClick={() => setPreviewScene(source)} className="h-6 flex-1 rounded border border-[#344457] text-[9px] font-semibold text-[#cbd5e1]">QUEUE PVW</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recorded Master Actions */}
          {recordedUrl && (
            <div className="studio-card flex flex-wrap items-center justify-between gap-3 rounded-lg p-3.5">
              <div className="text-[12px] text-[#e0e0e0]">
                Live recording ready ·{" "}
                <span className="font-mono text-[#909090]">
                  {recordedBlob ? `${(recordedBlob.size / (1024 * 1024)).toFixed(2)} MB WebM` : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={recordedUrl}
                  download={`drix-live-${Date.now()}.webm`}
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[#b83b44] px-3 text-[11.5px] font-medium text-white hover:bg-[#ca4a53]"
                >
                  <Download className="h-3.5 w-3.5" /> Download Recording
                </a>
                {projects.length > 0 && (
                  <>
                    <select
                      value={targetProjectId}
                      onChange={e => setTargetProjectId(e.target.value)}
                      className="h-8 rounded border border-[#374053] bg-[#11141a] px-2 text-[11.5px] text-white"
                    >
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={savingToProject}
                      onClick={() => void handleSaveRecordingToProject()}
                      className="studio-keycap inline-flex h-8 items-center gap-1.5 rounded px-3 text-[11.5px] text-white disabled:opacity-40 cursor-pointer"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      {savingToProject ? "Saving…" : "Save to Project"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: 6-INPUT CAMERA INGEST + IP/RTSP/NDI + AUDIO MIXER + LOWER THIRD */}
        <div className="space-y-4">
          <section className="studio-panel space-y-2 rounded-lg border border-[#2e3645] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div><h3 className="text-[12px] font-semibold text-white">Custom Template Deck</h3><p className="mt-0.5 text-[9px] text-[#8490a3]">Graphics Studio handoff · Preview → Program</p></div>
              <span className={`rounded px-2 py-1 text-[9px] font-bold ${customGraphicProgram?.active ? "bg-[#482329] text-[#ff9a9e]" : customGraphicPreview ? "bg-[#173b2c] text-[#8fd9b2]" : "bg-[#252b35] text-[#8b96a8]"}`}>{customGraphicProgram?.active ? "ON AIR" : customGraphicPreview ? "PREVIEW READY" : "NO TEMPLATE"}</span>
            </div>
            <div className="rounded border border-[#303949] bg-[#11161e] px-2.5 py-2 text-[10px] text-[#cbd5e1]">{customGraphicPreview?.template.name ?? "Open Graphics Studio and choose Send to Live to load a designed template."}</div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={!customGraphicPreview} onClick={() => {
                if (!customGraphicPreviewRef.current) return;
                const command: LiveGraphicCommand = { active: true, template: customGraphicPreviewRef.current.template, changedAt: Date.now() };
                customGraphicProgramRef.current = command;
                setCustomGraphicProgram(command);
                setStatus(`Custom graphic taken to Program: ${command.template.name}`);
              }} className="h-9 rounded bg-[#285f4c] px-2 text-[10px] font-bold text-white disabled:opacity-40">TAKE TO PGM</button>
              <button type="button" disabled={!customGraphicProgram?.active} onClick={() => {
                const current = customGraphicProgramRef.current;
                if (!current) return;
                const command: LiveGraphicCommand = { ...current, active: false, changedAt: Date.now() };
                customGraphicProgramRef.current = command;
                setCustomGraphicProgram(command);
                setStatus("Custom graphic is animating off air.");
              }} className="h-9 rounded border border-[#71383c] px-2 text-[10px] font-bold text-[#ef9a9e] disabled:opacity-40">TAKE OFF AIR</button>
            </div>
            <p className="text-[9px] leading-relaxed text-[#778397]">The Preview monitor shows the incoming template. TAKE TO PGM composites it into the Program canvas, recording, RTMP and NDI feed. TAKE OFF AIR plays its exit animation.</p>
          </section>
          <BroadcastGraphicsPanel value={graphics} onChange={setGraphics} onTake={() => setProgramGraphics(graphics)} onClear={() => setProgramGraphics(current => ({ ...current, enabled: false }))} />
          <ReplayBufferPanel getProgramStream={() => {
            const canvas = programCanvasRef.current;
            if (!canvas) throw new Error("Program canvas is not ready.");
            const stream = canvas.captureStream(resolveBroadcastEncoderProfile(encoderPreset).fps);
            mixDestRef.current?.stream.getAudioTracks().forEach(track => stream.addTrack(track.clone()));
            return stream;
          }} />

          {/* 4 Hardware / USB Capture / Virtual / Phone Camera Slots */}
          <div className="studio-panel space-y-3 rounded-lg border border-[#2e3645] p-3.5">
            <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-white">
                <Camera className="h-3.5 w-3.5" /> Hardware, USB Capture & Virtual Cameras
              </span>
              <span className="font-mono text-[10px] text-[#7c7c7c]">
                {videoDevices.length} FOUND
              </span>
            </div>

            {([0, 1, 2, 3] as CamSlotIndex[]).map(slot => (
              <div key={slot} className="space-y-1.5 rounded border border-[#2a313f] bg-[#181c24] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-medium text-[#e0e0e0]">
                    CAM {slot + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => void toggleCamera(slot)}
                    className={`h-6 rounded px-2.5 font-mono text-[10.5px] font-medium cursor-pointer ${
                      camLive[slot]
                        ? "bg-[#e5484d] text-white"
                        : "bg-[#b83b44] text-white hover:bg-[#ca4a53]"
                    }`}
                  >
                    {camLive[slot] ? "STOP" : "CONNECT"}
                  </button>
                </div>
                <select
                  value={camDeviceIds[slot]}
                  onChange={e =>
                    setCamDeviceIds(prev => {
                      const next = [...prev] as [string, string, string, string];
                      next[slot] = e.target.value;
                      return next;
                    })
                  }
                  className="h-7 w-full rounded border border-[#323a4b] bg-[#13161b] px-2 text-[11px] text-[#dcdcdc]"
                >
                  {videoDevices.length === 0 && <option value="">Default System Camera</option>}
                  {videoDevices.map((d, idx) => (
                    <option key={d.deviceId || idx} value={d.deviceId}>
                      [{classifyCameraDevice(d.label || "Camera")}] {d.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`flex h-8 w-full items-center justify-center gap-1.5 rounded border text-[11.5px] font-medium cursor-pointer ${
                screenLive
                  ? "border-[#e5484d] bg-[#e5484d]/20 text-white"
                  : "studio-keycap text-[#e0e0e0]"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              {screenLive ? "Stop Screen / Window Capture" : "Add Screen / Display Capture"}
            </button>
          </div>

          {/* Network / IP / Android DroidCam / iPhone / RTSP / NDI Camera Ingest */}
          <div className="studio-panel space-y-2.5 rounded-lg border border-[#2e3645] p-3.5">
            <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
              <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-white">
                <Globe className="h-3.5 w-3.5" /> VDO.Ninja, IP, RTSP &amp; Mobile Cameras
              </span>
              <Smartphone className="h-3.5 w-3.5 text-[#7a8699]" />
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#8d98ab]">
              Paste a <strong className="text-[#e2e8f0]">VDO.Ninja</strong> view link (<code className="text-[#cbd5e1]">https://vdo.ninja/?view=...</code>),
              DroidCam/IP Webcam URL (<code className="text-[#cbd5e1]">http://ip:4747/video</code>), <code className="text-[#cbd5e1]">rtsp://</code>, or <code className="text-[#cbd5e1]">ndi://</code>.
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="https://vdo.ninja/?view=... or http://ip:4747/video"
                value={netUrl}
                onChange={e => setNetUrl(e.target.value)}
                className="h-8 flex-1 rounded border border-[#343d4f] bg-[#13161b] px-2.5 text-[12px] text-white"
              />
              <button
                type="button"
                onClick={() => void handleConnectNetworkCamera()}
                className="h-8 rounded bg-[#b83b44] px-3 text-[12px] font-medium text-white hover:bg-[#ca4a53] cursor-pointer"
              >
                Connect
              </button>
            </div>
            {netInfo && (
              <div className="rounded border border-[#2f3747] bg-[#151921] p-2 text-[11px] text-[#b8b8b8]">
                {netInfo}
              </div>
            )}
            {bridgeCmd && (
              <div className="space-y-1 rounded border border-[#374053] bg-[#090909] p-2">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#888]">
                  <span>LOCAL FFMPEG RTSP → LIVE BRIDGE (POWERSHELL)</span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(bridgeCmd);
                      setCopiedCmd(true);
                      setTimeout(() => setCopiedCmd(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-white cursor-pointer"
                  >
                    {copiedCmd ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedCmd ? "Copied" : "Copy"}
                  </button>
                </div>
                <code className="block break-all font-mono text-[10px] text-[#d0d0d0]">{bridgeCmd}</code>
              </div>
            )}
          </div>

          {/* Broadcast Audio Mixer + Lower-Third Overlay */}
          <div className="studio-panel space-y-3 rounded-lg border border-[#2e3645] p-3.5">
            <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-white">
                <Mic className="h-3.5 w-3.5" /> Broadcast Audio Bus
              </span>
              <span className={`font-mono text-[10px] ${clipping ? "text-[#e5484d]" : "text-[#8a8a8a]"}`}>
                {clipping ? "CLIP!" : `${peakLevel}%`}
              </span>
            </div>

            <div className="flex gap-1.5">
              <select
                value={micId}
                onChange={e => setMicId(e.target.value)}
                className="h-8 flex-1 rounded border border-[#323a4b] bg-[#13161b] px-2 text-[11px] text-[#dcdcdc]"
              >
                {audioDevices.length === 0 && <option value="">Default Microphone</option>}
                {audioDevices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Mic ${i + 1}`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void toggleMic()}
                className={`h-8 rounded px-2.5 text-[11px] font-medium cursor-pointer ${
                  micLive ? "bg-[#e5484d] text-white" : "bg-[#b83b44] text-white hover:bg-[#ca4a53]"
                }`}
              >
                {micLive ? "Stop" : "Arm"}
              </button>
              <button
                type="button"
                onClick={() => setMicMuted(m => !m)}
                className="studio-keycap inline-flex h-8 w-8 items-center justify-center rounded text-[#d4d4d4] cursor-pointer"
              >
                {micMuted ? <MicOff className="h-3.5 w-3.5 text-[#e5484d]" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="studio-well overflow-hidden rounded border border-[#2c3442]">
              <canvas ref={waveCanvasRef} width={320} height={44} className="h-11 w-full" />
            </div>

            <div className="space-y-1.5 rounded border border-[#2c3442] bg-[#11151b] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9.5px] text-[#8791a1]">
                <span>MIC POST-GAIN PEAK</span>
                <span className={clipping ? "text-[#ef6b70]" : "text-[#d4dbe5]"}>
                  {micPeakDb <= -59 ? "-∞" : micPeakDb.toFixed(1)} dBFS
                </span>
              </div>
              <div className="flex h-2.5 items-center gap-px overflow-hidden rounded-sm bg-[#080b0f]">
                {Array.from({ length: 40 }, (_, i) => {
                  const active = i < Math.round(peakLevel * 0.4);
                  const warning = i >= 28;
                  return (
                    <span
                      key={i}
                      className={`h-full flex-1 ${active ? (clipping ? "bg-[#e5484d]" : warning ? "bg-[#d4a44c]" : "bg-[#7eaa98]") : "bg-transparent"}`}
                    />
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[10.5px] text-[#8a8a8a]">
                <span>Mic Input Gain</span>
                <span className="font-mono text-white">{micGain.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={Math.round(micGain * 100)}
                onChange={e => setMicGain(Number(e.target.value) / 100)}
                className="studio-slider w-full"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[10.5px] text-[#8a8a8a]">
                <span>Mic Pan</span>
                <span className="font-mono text-white">{micPan === 0 ? "C" : micPan < 0 ? `L${Math.round(Math.abs(micPan) * 100)}` : `R${Math.round(micPan * 100)}`}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={Math.round(micPan * 100)}
                onChange={e => setMicPan(Number(e.target.value) / 100)}
                className="studio-slider w-full"
              />
            </label>

            <div className="rounded border border-[#303949] bg-[#171c24] p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#aeb8c8]">Master broadcast output</span>
                <button type="button" onClick={() => setMasterMuted(value => !value)} className={`h-6 rounded border px-2 text-[9px] font-bold ${masterMuted ? "border-[#b83b44] bg-[#8f343a] text-white" : "border-[#394457] text-[#c5cedb]"}`}>{masterMuted ? "MUTED" : "MUTE"}</button>
              </div>
              <label className="flex items-center gap-3">
                <span className="text-[9px] text-[#8994a5]">MASTER</span>
                <input type="range" min={0} max={150} value={Math.round(masterGain * 100)} onChange={e => setMasterGain(Number(e.target.value) / 100)} className="studio-slider min-w-0 flex-1" />
                <span className="w-10 text-right font-mono text-[10px] text-white">{masterGain.toFixed(2)}×</span>
              </label>
              <div className="mt-2 flex items-center justify-between border-t border-[#303949] pt-2">
                <div><div className="text-[9px] font-semibold text-[#c4ccd8]">HEADPHONE MONITOR</div><div className="text-[8px] text-[#778397]">Local live audio · headphones recommended</div></div>
                <button type="button" onClick={() => setMonitorEnabled(value => !value)} className="h-6 rounded border border-[#394457] px-2 text-[9px] font-semibold text-[#c5cedb]">{monitorEnabled ? "ON" : "OFF"}</button>
              </div>
              <BroadcastAudioProcessingPanel threshold={compressorThreshold} ratio={compressorRatio} highPassEnabled={highPassEnabled} onThresholdChange={setCompressorThreshold} onRatioChange={setCompressorRatio} onHighPassChange={setHighPassEnabled} />
            </div>

            <div className="space-y-2 border-t border-[#2a313f] pt-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8994a5]">Additional input channels</span>
                <span className="font-mono text-[9px] text-[#687386]">CH 02–04</span>
              </div>
              {auxChannels.map((channel, index) => (
                <div key={channel.id} className="rounded border border-[#303949] bg-[#11151b] p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-[#d9dee7]">MIC {String(channel.id).padStart(2, "0")}</span>
                    <span className={`h-1.5 w-1.5 rounded-full ${channel.live ? "bg-[#48b887]" : "bg-[#4c5666]"}`} />
                  </div>
                  <div className="flex gap-1.5">
                    <select value={channel.deviceId} onChange={e => setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, deviceId: e.target.value } : item))} disabled={channel.live} className="h-7 min-w-0 flex-1 rounded border border-[#323a4b] bg-[#171c24] px-1.5 text-[10px] text-[#dcdcdc]">
                      <option value="">Default input</option>
                      {audioDevices.map((device, i) => <option key={device.deviceId || i} value={device.deviceId}>{device.label || `Input ${i + 1}`}</option>)}
                    </select>
                    <button type="button" onClick={() => void toggleAuxMic(index)} className={`h-7 rounded px-2.5 text-[10px] font-semibold ${channel.live ? "bg-[#8f343a] text-white" : "bg-[#285f4c] text-white"}`}>{channel.live ? "DISARM" : "ARM"}</button>
                    <button type="button" onClick={() => setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, muted: !item.muted } : item))} disabled={!channel.live} className={`h-7 w-8 rounded border border-[#343d4f] text-[10px] ${channel.muted ? "text-[#e66a70]" : "text-[#b7c1ce]"} disabled:opacity-30`}>{channel.muted ? "M" : "U"}</button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="flex justify-between text-[9px] text-[#8994a5]"><span>GAIN</span><span className="font-mono text-[#dce2eb]">{channel.gain.toFixed(2)}×</span></span>
                      <input type="range" min={0} max={200} value={Math.round(channel.gain * 100)} onChange={e => setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, gain: Number(e.target.value) / 100 } : item))} className="studio-slider w-full" />
                    </label>
                    <label className="space-y-1">
                      <span className="flex justify-between text-[9px] text-[#8994a5]"><span>PAN</span><span className="font-mono text-[#dce2eb]">{channel.pan === 0 ? "C" : channel.pan < 0 ? `L${Math.round(-channel.pan * 100)}` : `R${Math.round(channel.pan * 100)}`}</span></span>
                      <input type="range" min={-100} max={100} value={Math.round(channel.pan * 100)} onChange={e => setAuxChannels(prev => prev.map((item, i) => i === index ? { ...item, pan: Number(e.target.value) / 100 } : item))} className="studio-slider w-full" />
                    </label>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded bg-[#080b0f]"><div className="h-full bg-[#78b59a] transition-[width] duration-75" style={{ width: `${channel.peak}%` }} /></div>
                </div>
              ))}
              <div className="rounded border border-[#303949] bg-[#171c24] px-2.5 py-2 text-[9px] leading-relaxed text-[#8994a5]">All armed microphones feed the shared broadcast bus through a master dynamics stage before recording.</div>
            </div>

            <div className="space-y-2 border-t border-[#2a313f] pt-2.5">
              <label className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <span className="flex items-center gap-1.5">
                  <Type className="h-3.5 w-3.5" /> Broadcast Lower-Third
                </span>
                <input
                  type="checkbox"
                  checked={showLowerThird}
                  onChange={e => setShowLowerThird(e.target.checked)}
                  className="accent-[#ca4a53]"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={lowerThirdTitle}
                  onChange={e => setLowerThirdTitle(e.target.value)}
                  className="h-7 rounded border border-[#323a4b] bg-[#13161b] px-2 text-[11px] text-white"
                />
                <input
                  type="text"
                  value={lowerThirdSub}
                  onChange={e => setLowerThirdSub(e.target.value)}
                  className="h-7 rounded border border-[#323a4b] bg-[#13161b] px-2 text-[11px] text-[#b8b8b8]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
