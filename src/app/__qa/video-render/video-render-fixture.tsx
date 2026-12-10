"use client";

import { useState } from "react";
import {
  DEFAULT_CLIP_AUDIO,
  DEFAULT_CLIP_EFFECTS,
  DEFAULT_COLOR_GRADE,
  DEFAULT_KEYFRAMES,
  DEFAULT_TRANSFORM
} from "@/lib/types";
import { renderSequenceLocally } from "@/lib/local-renderer";

export function VideoRenderFixture() {
  const [status, setStatus] = useState("READY");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ bytes: number; mimeType: string } | null>(null);

  async function runFixture() {
    setStatus("GENERATING SOURCE VIDEO");
    setResult(null);
    let sourceUrl: string | null = null;
    try {
      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = 320;
      sourceCanvas.height = 180;
      const sourceContext = sourceCanvas.getContext("2d");
      if (!sourceContext || !sourceCanvas.captureStream || typeof MediaRecorder === "undefined") {
        throw new Error("Canvas capture or MediaRecorder is unavailable.");
      }
      const stream = sourceCanvas.captureStream(30);
      const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
        .find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("No supported WebM recording format is available.");
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const sourceReady = new Promise<Blob>((resolve, reject) => {
        recorder.onerror = () => reject(new Error("Could not create source video fixture."));
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });
      recorder.start(100);
      let frame = 0;
      const draw = () => {
        sourceContext.fillStyle = frame % 2 ? "#1d5c78" : "#c24b52";
        sourceContext.fillRect(0, 0, 320, 180);
        sourceContext.fillStyle = "#ffffff";
        sourceContext.font = "bold 24px sans-serif";
        sourceContext.fillText("DRIX QA " + frame, 18, 96);
        frame++;
      };
      draw();
      const drawTimer = window.setInterval(draw, 33);
      await new Promise(resolve => window.setTimeout(resolve, 1100));
      window.clearInterval(drawTimer);
      recorder.stop();
      const sourceBlob = await sourceReady;
      stream.getTracks().forEach(track => track.stop());
      if (!sourceBlob.size) throw new Error("Generated source video is empty.");
      sourceUrl = URL.createObjectURL(sourceBlob);

      setStatus("RENDERING TWO CLIPS · KEYFRAMES · CROSS DISSOLVE");
      const clips = [
        {
          url: sourceUrl, trimStart: 0, trimEnd: 0.45, speed: 1, transitionIn: "none" as const,
          transform: { ...DEFAULT_TRANSFORM }, keyframes: { ...DEFAULT_KEYFRAMES },
          color: { ...DEFAULT_COLOR_GRADE }, effects: { ...DEFAULT_CLIP_EFFECTS },
          audio: { ...DEFAULT_CLIP_AUDIO }
        },
        {
          url: sourceUrl, trimStart: 0, trimEnd: 0.45, speed: 1, transitionIn: "cross-dissolve" as const,
          transform: { ...DEFAULT_TRANSFORM, scale: 100, x: 0, y: 0 },
          keyframes: { ...DEFAULT_KEYFRAMES, enabled: true, endScale: 112, endX: 8, endY: -4 },
          color: { ...DEFAULT_COLOR_GRADE }, effects: { ...DEFAULT_CLIP_EFFECTS },
          audio: { ...DEFAULT_CLIP_AUDIO }
        }
      ];
      const rendered = await renderSequenceLocally({
        clips,
        aspectRatio: "16:9",
        fps: 30,
        captions: [],
        captionStyle: { fontSize: 18, position: "bottom", background: true, uppercase: false },
        onProgress: pct => setProgress(pct)
      });
      if (!rendered.blob.size || !rendered.mimeType.startsWith("video/")) {
        throw new Error("Renderer returned an empty or non-video output.");
      }
      setResult({ bytes: rendered.blob.size, mimeType: rendered.mimeType });
      setStatus("PASS");
      URL.revokeObjectURL(rendered.url);
    } catch (error) {
      setStatus("FAIL · " + (error instanceof Error ? error.message : "Unknown render failure"));
    } finally {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    }
  }

  return <main style={{ minHeight: "100vh", background: "#10141b", color: "#e8edf5", padding: 32, fontFamily: "system-ui" }}>
    <h1 style={{ fontSize: 24, fontWeight: 700 }}>DRIX STUDIO · Video Render QA</h1>
    <p style={{ color: "#9aa8ba", marginTop: 8 }}>Browser fixture for the production local renderer: source decoding, playback, keyframe interpolation, cross-dissolve and MediaRecorder output.</p>
    <button data-testid="run-video-render" onClick={() => void runFixture()} style={{ marginTop: 24, background: "#b83b44", padding: "12px 18px", borderRadius: 6, color: "white", fontWeight: 600 }}>Run video render fixture</button>
    <div style={{ marginTop: 24, border: "1px solid #39485c", borderRadius: 8, padding: 16, maxWidth: 560 }}>
      <div data-testid="render-result" data-bytes={result?.bytes ?? 0} style={{ fontWeight: 700 }}>{status}</div>
      <div style={{ marginTop: 10, height: 8, background: "#273244", borderRadius: 8, overflow: "hidden" }}>
        <div style={{ height: "100%", width: progress + "%", background: "#4cae86" }} />
      </div>
      {result && <p style={{ marginTop: 12, color: "#9ed8b9" }}>{result.mimeType} · {result.bytes.toLocaleString()} bytes</p>}
    </div>
  </main>;
}
