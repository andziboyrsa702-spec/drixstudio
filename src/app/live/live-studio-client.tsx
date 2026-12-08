"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Circle,
  Columns2,
  Download,
  Info,
  Mic,
  Monitor,
  PictureInPicture2,
  RefreshCw,
  Square,
  UploadCloud,
  Video
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/timecode";

type DeviceOption = { deviceId: string; label: string };
type SceneId = "cam1" | "cam2" | "split" | "pip" | "screen";

export function LiveStudioClient({
  projects,
  userId
}: {
  projects: { id: string; name: string }[];
  userId: string;
}) {
  const router = useRouter();
  const programCanvasRef = useRef<HTMLCanvasElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const cam1VideoRef = useRef<HTMLVideoElement>(null);
  const cam2VideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);

  const cam1StreamRef = useRef<MediaStream | null>(null);
  const cam2StreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [cameras, setCameras] = useState<DeviceOption[]>([]);
  const [mics, setMics] = useState<DeviceOption[]>([]);
  const [cam1Id, setCam1Id] = useState("");
  const [cam2Id, setCam2Id] = useState("");
  const [micId, setMicId] = useState("");
  const [cam1Active, setCam1Active] = useState(false);
  const [cam2Active, setCam2Active] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const [micActive, setMicActive] = useState(false);

  const [programScene, setProgramScene] = useState<SceneId>("cam1");
  const [transitionMode, setTransitionMode] = useState<"cut" | "fade">("fade");
  const fadeAlphaRef = useRef(1);
  const [micGain, setMicGain] = useState(100);
  const [micPeakDb, setMicPeakDb] = useState(-60);
  const [clipping, setClipping] = useState(false);

  const [showLowerThird, setShowLowerThird] = useState(true);
  const [lowerName, setLowerName] = useState("DRIX Live Studio");
  const [lowerTitle, setLowerTitle] = useState("Multi-Camera Broadcast Feed");

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<{ blob: Blob; url: string; ext: string } | null>(
    null
  );
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id ?? "");
  const [uploadingRec, setUploadingRec] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "Scan devices to connect USB webcams, capture cards, DroidCam/virtual cameras and microphones."
  );
  const [errorMsg, setErrorMsg] = useState("");

  async function scanDevices() {
    setErrorMsg("");
    try {
      // Request temporary permission so browser exposes real device labels
      const temp = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }).catch(() => null);
      const list = await navigator.mediaDevices.enumerateDevices();
      temp?.getTracks().forEach(t => t.stop());

      const vList = list
        .filter(d => d.kind === "videoinput")
        .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Camera ${i + 1}` }));
      const aList = list
        .filter(d => d.kind === "audioinput")
        .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Microphone ${i + 1}` }));

      setCameras(vList);
      setMics(aList);
      if (vList[0] && !cam1Id) setCam1Id(vList[0].deviceId);
      if (vList[1] && !cam2Id) setCam2Id(vList[1].deviceId);
      if (aList[0] && !micId) setMicId(aList[0].deviceId);
      setStatusMsg(`Detected ${vList.length} camera(s) and ${aList.length} microphone(s).`);
    } catch (err) {
      setErrorMsg(
        `Device enumeration failed: ${err instanceof Error ? err.message : "Allow camera/mic permissions"}`
      );
    }
  }

  useEffect(() => {
    void scanDevices();
    return () => {
      cam1StreamRef.current?.getTracks().forEach(t => t.stop());
      cam2StreamRef.current?.getTracks().forEach(t => t.stop());
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      void audioCtxRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleCamera(slot: 1 | 2) {
    setErrorMsg("");
    const ref = slot === 1 ? cam1StreamRef : cam2StreamRef;
    const videoEl = slot === 1 ? cam1VideoRef.current : cam2VideoRef.current;
    const isActive = slot === 1 ? cam1Active : cam2Active;
    const deviceId = slot === 1 ? cam1Id : cam2Id;

    if (isActive) {
      ref.current?.getTracks().forEach(t => t.stop());
      ref.current = null;
      if (videoEl) videoEl.srcObject = null;
      if (slot === 1) setCam1Active(false);
      else setCam2Active(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        },
        audio: false
      });
      ref.current = stream;
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play();
      }
      if (slot === 1) setCam1Active(true);
      else setCam2Active(true);
      setStatusMsg(`Connected Camera ${slot}.`);
    } catch (err) {
      setErrorMsg(
        `Could not open Camera ${slot}: ${err instanceof Error ? err.message : "Check permissions or device lock"}`
      );
    }
  }

  async function toggleScreenCapture() {
    setErrorMsg("");
    if (screenActive) {
      screenStreamRef.current?.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
      setScreenActive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenStreamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => setScreenActive(false));
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
        await screenVideoRef.current.play();
      }
      setScreenActive(true);
      setProgramScene("screen");
    } catch (err) {
      setErrorMsg(`Screen capture cancelled: ${err instanceof Error ? err.message : "Denied"}`);
    }
  }

  async function toggleMicrophone() {
    setErrorMsg("");
    if (micActive) {
      micStreamRef.current?.getTracks().forEach(t => t.stop());
      micStreamRef.current = null;
      setMicActive(false);
      setMicPeakDb(-60);
      setClipping(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(micId ? { deviceId: { exact: micId } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      micStreamRef.current = stream;
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();

      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = micGain / 100;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const dest = audioDestRef.current ?? ctx.createMediaStreamDestination();
      audioDestRef.current = dest;

      src.connect(gain).connect(analyser).connect(dest);
      micGainNodeRef.current = gain;
      analyserRef.current = analyser;
      setMicActive(true);
      setStatusMsg("Live microphone monitoring active.");
    } catch (err) {
      setErrorMsg(`Microphone error: ${err instanceof Error ? err.message : "Permission denied"}`);
    }
  }

  useEffect(() => {
    if (micGainNodeRef.current && audioCtxRef.current) {
      micGainNodeRef.current.gain.setTargetAtTime(micGain / 100, audioCtxRef.current.currentTime, 0.02);
    }
  }, [micGain]);

  function switchScene(next: SceneId) {
    if (next === programScene) return;
    if (transitionMode === "fade") fadeAlphaRef.current = 0.08;
    setProgramScene(next);
  }

  // Real-time 30 FPS Program Canvas Compositor + Live Audio Waveform Monitor
  useEffect(() => {
    let raf = 0;
    const waveData = new Float32Array(1024);

    const drawCover = (
      ctx: CanvasRenderingContext2D,
      v: HTMLVideoElement | null,
      x: number,
      y: number,
      w: number,
      h: number
    ) => {
      if (!v || v.readyState < 2 || !v.videoWidth) {
        ctx.fillStyle = "#0e0e0e";
        ctx.fillRect(x, y, w, h);
        return;
      }
      const scale = Math.max(w / v.videoWidth, h / v.videoHeight);
      const dw = v.videoWidth * scale;
      const dh = v.videoHeight * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(v, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      ctx.restore();
    };

    const renderLoop = () => {
      const canvas = programCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          if (fadeAlphaRef.current < 1) {
            fadeAlphaRef.current = Math.min(1, fadeAlphaRef.current + 0.08);
          }

          ctx.fillStyle = "#060606";
          ctx.fillRect(0, 0, W, H);
          ctx.save();
          ctx.globalAlpha = fadeAlphaRef.current;

          if (programScene === "cam1") {
            drawCover(ctx, cam1VideoRef.current, 0, 0, W, H);
          } else if (programScene === "cam2") {
            drawCover(ctx, cam2VideoRef.current, 0, 0, W, H);
          } else if (programScene === "split") {
            drawCover(ctx, cam1VideoRef.current, 0, 0, W / 2 - 2, H);
            drawCover(ctx, cam2VideoRef.current, W / 2 + 2, 0, W / 2 - 2, H);
          } else if (programScene === "pip") {
            drawCover(ctx, cam1VideoRef.current, 0, 0, W, H);
            const pw = W * 0.28;
            const ph = H * 0.28;
            drawCover(ctx, cam2VideoRef.current, W - pw - 28, H - ph - 28, pw, ph);
            ctx.strokeStyle = "rgba(255,255,255,0.45)";
            ctx.lineWidth = 2;
            ctx.strokeRect(W - pw - 28, H - ph - 28, pw, ph);
          } else if (programScene === "screen") {
            drawCover(ctx, screenVideoRef.current, 0, 0, W, H);
            if (cam1Active) {
              const pw = W * 0.24;
              const ph = H * 0.24;
              drawCover(ctx, cam1VideoRef.current, W - pw - 24, H - ph - 24, pw, ph);
              ctx.strokeStyle = "rgba(255,255,255,0.4)";
              ctx.lineWidth = 2;
              ctx.strokeRect(W - pw - 24, H - ph - 24, pw, ph);
            }
          }
          ctx.restore();

          // Lower-third broadcast plate
          if (showLowerThird && (lowerName.trim() || lowerTitle.trim())) {
            ctx.fillStyle = "rgba(14, 14, 14, 0.88)";
            ctx.fillRect(36, H - 108, 430, 72);
            ctx.fillStyle = "#f2f2f2";
            ctx.fillRect(36, H - 108, 5, 72);
            ctx.font = "600 22px Inter, -apple-system, sans-serif";
            ctx.fillText(lowerName, 56, H - 76, 390);
            ctx.fillStyle = "#a6a6a6";
            ctx.font = "400 15px Inter, -apple-system, sans-serif";
            ctx.fillText(lowerTitle, 56, H - 51, 390);
          }
        }
      }

      // Live audio waveform + clipping check
      const analyser = analyserRef.current;
      const wCanvas = waveCanvasRef.current;
      if (analyser && wCanvas) {
        const wCtx = wCanvas.getContext("2d");
        if (wCtx) {
          analyser.getFloatTimeDomainData(waveData);
          let peak = 0;
          for (let i = 0; i < waveData.length; i++) {
            const a = Math.abs(waveData[i]);
            if (a > peak) peak = a;
          }
          const db = peak > 0.0001 ? Math.max(-60, 20 * Math.log10(peak)) : -60;
          setMicPeakDb(db);
          setClipping(db > -1.0);

          const ww = wCanvas.width;
          const wh = wCanvas.height;
          wCtx.fillStyle = "#080808";
          wCtx.fillRect(0, 0, ww, wh);
          wCtx.strokeStyle = db > -1 ? "#e5484d" : "#4ec98c";
          wCtx.lineWidth = 1.5;
          wCtx.beginPath();
          for (let i = 0; i < waveData.length; i += 2) {
            const x = (i / waveData.length) * ww;
            const y = wh / 2 + waveData[i] * (wh * 0.45);
            if (i === 0) wCtx.moveTo(x, y);
            else wCtx.lineTo(x, y);
          }
          wCtx.stroke();
        }
      }

      raf = requestAnimationFrame(renderLoop);
    };

    raf = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(raf);
  }, [programScene, cam1Active, showLowerThird, lowerName, lowerTitle]);

  function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      setRecording(false);
      return;
    }

    const canvas = programCanvasRef.current;
    if (!canvas) return;
    setErrorMsg("");
    if (recordedBlob?.url) URL.revokeObjectURL(recordedBlob.url);
    setRecordedBlob(null);

    const videoStream = canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (audioDestRef.current) {
      tracks.push(...audioDestRef.current.stream.getAudioTracks());
    }
    const combined = new MediaStream(tracks);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = e => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      setRecordedBlob({ blob, url, ext: "webm" });
      setStatusMsg("Live recording saved. Preview, download or upload directly to your project.");
    };

    recorderRef.current = rec;
    rec.start(250);
    setRecSeconds(0);
    setRecording(true);
    recTimerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
    setStatusMsg("Recording live program feed — switch cameras/scenes freely without interruption.");
  }

  async function saveRecordingToProject() {
    if (!recordedBlob || !targetProjectId) return;
    setUploadingRec(true);
    setErrorMsg("");
    try {
      const supabase = createClient();
      const filename = `Live_Recording_${new Date().toISOString().replace(/[:.]/g, "-")}.${recordedBlob.ext}`;
      const objectPath = `${targetProjectId}/${crypto.randomUUID()}-${filename}`;
      const { error: upErr } = await supabase.storage
        .from("project-media")
        .upload(objectPath, recordedBlob.blob, { contentType: "video/webm", upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase.from("media_assets").insert({
        project_id: targetProjectId,
        uploaded_by: userId,
        bucket_id: "project-media",
        object_path: objectPath,
        original_filename: filename,
        media_type: "video",
        mime_type: "video/webm",
        size_bytes: recordedBlob.blob.size,
        metadata: { folder: "Live Recordings" }
      });
      if (dbErr) throw new Error(dbErr.message);

      setStatusMsg(`Saved "${filename}" to your project Media Library.`);
      router.refresh();
    } catch (err) {
      setErrorMsg(`Upload failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setUploadingRec(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Hidden source video elements feeding the live canvas compositor */}
      <video ref={cam1VideoRef} muted playsInline className="hidden" />
      <video ref={cam2VideoRef} muted playsInline className="hidden" />
      <video ref={screenVideoRef} muted playsInline className="hidden" />

      {errorMsg && (
        <div className="rounded-lg border border-[#4a2020] bg-[#1a1010] px-4 py-2.5 text-[12.5px] text-[#f0a5a5]">
          {errorMsg}
        </div>
      )}

      {/* Top Live Control Deck */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222222] bg-[#121212] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void scanDevices()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2c2c2c] bg-[#181818] px-3 text-[12px] text-[#dedede] hover:border-[#4a4a4a] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Scan hardware
          </button>

          <button
            type="button"
            onClick={() => void toggleScreenCapture()}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[12px] cursor-pointer ${
              screenActive
                ? "border-[#f2f2f2] bg-[#242424] text-white"
                : "border-[#2c2c2c] bg-[#181818] text-[#b5b5b5] hover:text-white"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            {screenActive ? "Stop screen" : "Share screen"}
          </button>

          <select
            value={transitionMode}
            onChange={e => setTransitionMode(e.target.value as "cut" | "fade")}
            aria-label="Transition mode"
            className="h-8 rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-white"
          >
            <option value="fade">Transition: Smooth Fade</option>
            <option value="cut">Transition: Hard Cut</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          {recording && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#e5484d]">
              <Circle className="h-2.5 w-2.5 fill-current animate-pulse" />
              REC {formatDuration(recSeconds)}
            </span>
          )}
          <button
            type="button"
            onClick={toggleRecording}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-4 text-[12.5px] font-medium cursor-pointer ${
              recording
                ? "bg-[#e5484d] text-white hover:bg-[#d13b40]"
                : "bg-[#f2f2f2] text-[#0a0a0a] hover:bg-white"
            }`}
          >
            {recording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Circle className="h-3.5 w-3.5 fill-current text-[#e5484d]" />}
            {recording ? "Stop recording" : "Start live recording"}
          </button>
        </div>
      </div>

      {/* Main Live Production Grid */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        {/* Left: Live Program Output + Scene Switcher */}
        <div className="space-y-4">
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4">
            <div className="mb-2.5 flex items-center justify-between text-[11.5px] text-[#8a8a8a]">
              <span className="font-medium text-white">Program output (1280×720 · 30 fps)</span>
              <span>{statusMsg}</span>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#242424] bg-black">
              <canvas
                ref={programCanvasRef}
                width={1280}
                height={720}
                className="block aspect-video w-full"
              />
            </div>

            {/* Scene Switcher Bar */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(
                [
                  { id: "cam1", label: "Cam 1 Full", icon: Camera },
                  { id: "cam2", label: "Cam 2 Full", icon: Camera },
                  { id: "split", label: "2-Up Split", icon: Columns2 },
                  { id: "pip", label: "Cam PiP", icon: PictureInPicture2 },
                  { id: "screen", label: "Screen + Cam", icon: Monitor }
                ] as const
              ).map(scene => {
                const Icon = scene.icon;
                const active = programScene === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => switchScene(scene.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-md border py-2 text-[12px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#e5484d] bg-[#241314] text-white"
                        : "border-[#262626] bg-[#161616] text-[#9a9a9a] hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {scene.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recorded Output Preview & Save to Project */}
          {recordedBlob && (
            <section className="rounded-xl border border-[#242424] bg-[#121212] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-medium text-white">Recorded live production</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {projects.length > 0 && (
                    <>
                      <select
                        value={targetProjectId}
                        onChange={e => setTargetProjectId(e.target.value)}
                        className="h-8 rounded-md border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-white"
                      >
                        {projects.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={uploadingRec}
                        onClick={() => void saveRecordingToProject()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#f2f2f2] px-3 text-[12px] font-medium text-[#0a0a0a] hover:bg-white disabled:opacity-45 cursor-pointer"
                      >
                        <UploadCloud className="h-3.5 w-3.5" />
                        {uploadingRec ? "Saving…" : "Save to project"}
                      </button>
                    </>
                  )}
                  <a
                    href={recordedBlob.url}
                    download={`drix_live_${Date.now()}.${recordedBlob.ext}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#303030] bg-[#1a1a1a] px-3 text-[12px] text-white hover:border-[#555555]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              </div>
              <video
                src={recordedBlob.url}
                controls
                className="aspect-video w-full rounded-md border border-[#242424] bg-black"
              />
            </section>
          )}
        </div>

        {/* Right: Camera Sources, Live Audio Monitor & Overlays */}
        <aside className="space-y-4">
          {/* Hardware Cameras */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-3">
            <h2 className="text-[13px] font-medium text-white">Camera inputs</h2>
            {([1, 2] as const).map(slot => {
              const active = slot === 1 ? cam1Active : cam2Active;
              const val = slot === 1 ? cam1Id : cam2Id;
              const setVal = slot === 1 ? setCam1Id : setCam2Id;
              return (
                <div key={slot} className="space-y-1.5 rounded-md border border-[#222222] bg-[#161616] p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white">
                      <Video className="h-3.5 w-3.5 text-[#8a8a8a]" /> Camera {slot}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleCamera(slot)}
                      className={`rounded px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                        active
                          ? "bg-[#2a1213] text-[#f0a5a5] border border-[#5a2426]"
                          : "bg-[#f2f2f2] text-[#0a0a0a]"
                      }`}
                    >
                      {active ? "Disconnect" : "Connect"}
                    </button>
                  </div>
                  <select
                    value={val}
                    onChange={e => setVal(e.target.value)}
                    disabled={active}
                    className="h-8 w-full rounded border border-[#2a2a2a] bg-[#0b0b0b] px-2 text-[11.5px] text-[#dedede]"
                  >
                    {cameras.length ? (
                      cameras.map(c => (
                        <option key={c.deviceId} value={c.deviceId}>
                          {c.label}
                        </option>
                      ))
                    ) : (
                      <option value="">No camera detected</option>
                    )}
                  </select>
                </div>
              );
            })}
          </section>

          {/* Live Microphone Monitor & Waveform */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white">
                <Mic className="h-3.5 w-3.5 text-[#8a8a8a]" /> Live audio monitor
              </span>
              <button
                type="button"
                onClick={() => void toggleMicrophone()}
                className={`rounded px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                  micActive
                    ? "bg-[#2a1213] text-[#f0a5a5] border border-[#5a2426]"
                    : "bg-[#f2f2f2] text-[#0a0a0a]"
                }`}
              >
                {micActive ? "Mute / Stop" : "Enable mic"}
              </button>
            </div>

            <select
              value={micId}
              onChange={e => setMicId(e.target.value)}
              disabled={micActive}
              className="h-8 w-full rounded border border-[#2a2a2a] bg-[#0b0b0b] px-2 text-[11.5px] text-[#dedede]"
            >
              {mics.length ? (
                mics.map(m => (
                  <option key={m.deviceId} value={m.deviceId}>
                    {m.label}
                  </option>
                ))
              ) : (
                <option value="">No microphone detected</option>
              )}
            </select>

            <div className="overflow-hidden rounded border border-[#242424] bg-[#080808]">
              <canvas ref={waveCanvasRef} width={340} height={68} className="block h-[68px] w-full" />
            </div>

            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#8a8a8a]">
                Peak: {micPeakDb <= -59 ? "-∞ dB" : `${micPeakDb.toFixed(1)} dB`}
              </span>
              {clipping && <span className="font-semibold text-[#e5484d]">CLIPPING</span>}
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-[#8a8a8a]">Input gain</span>
                <span className="font-mono text-white">{micGain}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={micGain}
                onChange={e => setMicGain(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>
          </section>

          {/* Broadcast Lower-Third Overlay */}
          <section className="rounded-xl border border-[#222222] bg-[#121212] p-4 space-y-2.5">
            <label className="flex items-center justify-between text-[13px] font-medium text-white">
              <span>Lower-third overlay</span>
              <input
                type="checkbox"
                checked={showLowerThird}
                onChange={e => setShowLowerThird(e.target.checked)}
                className="accent-white"
              />
            </label>
            <input
              value={lowerName}
              onChange={e => setLowerName(e.target.value)}
              placeholder="Speaker name"
              className="h-8 w-full rounded border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-white"
            />
            <input
              value={lowerTitle}
              onChange={e => setLowerTitle(e.target.value)}
              placeholder="Title / topic"
              className="h-8 w-full rounded border border-[#2a2a2a] bg-[#0b0b0b] px-2.5 text-[12px] text-[#9a9a9a]"
            />
          </section>

          {/* Transparent Hardware Protocol Note */}
          <div className="flex items-start gap-2 rounded-lg border border-[#222222] bg-[#111111] p-3 text-[11.5px] text-[#7a7a7a]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a8a8a]" />
            <span>
              Browser capture natively supports USB webcams, capture cards, screen sharing, and
              virtual cameras (DroidCam / OBS Virtual Cam). Direct RTSP, NDI, RTMP and SRT broadcast
              protocols require a native desktop ingest bridge.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
