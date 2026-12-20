"use client";

import { useEffect, useRef, useState } from "react";
import { CircleStop, Download, Radio, RotateCcw } from "lucide-react";

type ReplaySegment = { id: number; blob: Blob; createdAt: number; durationSeconds: number };

const SEGMENT_SECONDS = 12;
const MAX_SEGMENTS = 5;
const MAX_BUFFER_BYTES = 100 * 1024 * 1024;

export function ReplayBufferPanel({ getProgramStream }: { getProgramStream: () => MediaStream }) {
  const [active, setActive] = useState(false);
  const [segments, setSegments] = useState<ReplaySegment[]>([]);
  const [message, setMessage] = useState("Replay buffer is off.");
  const [bufferBytes, setBufferBytes] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rotateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const segmentsRef = useRef<ReplaySegment[]>([]);
  const nextIdRef = useRef(1);
  const activeRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeRef.current = false;
      if (rotateTimerRef.current) clearTimeout(rotateTimerRef.current);
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  function publishSegments(next: ReplaySegment[]) {
    segmentsRef.current = next;
    if (!mountedRef.current) return;
    setSegments(next);
    setBufferBytes(next.reduce((sum, item) => sum + item.blob.size, 0));
  }

  function startSegment() {
    const stream = streamRef.current;
    if (!stream || !activeRef.current) return;
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 192_000 });
    } catch {
      activeRef.current = false;
      setActive(false);
      setMessage("This browser cannot start the replay recorder.");
      stream.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      return;
    }
    recorderRef.current = recorder;
    recorder.ondataavailable = event => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      activeRef.current = false;
      setActive(false);
      setMessage("Replay capture encountered a media recorder error.");
    };
    recorder.onstop = () => {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size > 0 && blob.size <= MAX_BUFFER_BYTES) {
        const next = [...segmentsRef.current, { id: nextIdRef.current++, blob, createdAt: startedAt, durationSeconds }];
        let total = next.reduce((sum, item) => sum + item.blob.size, 0);
        while (next.length > MAX_SEGMENTS || total > MAX_BUFFER_BYTES) {
          const removed = next.shift();
          if (!removed) break;
          total -= removed.blob.size;
        }
        publishSegments(next);
      }
      if (activeRef.current && mountedRef.current) {
        setMessage("Replay segment captured. Rolling buffer is recording the next segment.");
      }
    };
    recorder.start(1000);
    rotateTimerRef.current = setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
      if (activeRef.current) startSegment();
    }, SEGMENT_SECONDS * 1000);
  }

  function start() {
    if (activeRef.current) return;
    try {
      const stream = getProgramStream();
      streamRef.current = stream;
      activeRef.current = true;
      setActive(true);
      setMessage("Replay buffer warming up. First clip will be ready after 12 seconds.");
      startSegment();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start replay capture.");
    }
  }

  function stop() {
    activeRef.current = false;
    if (rotateTimerRef.current) clearTimeout(rotateTimerRef.current);
    rotateTimerRef.current = null;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setActive(false);
    setMessage("Replay buffer stopped. Saved segments remain available until this page closes.");
  }

  function save(segment: ReplaySegment) {
    const url = URL.createObjectURL(segment.blob);
    const anchor = document.createElement("a");
    const stamp = new Date(segment.createdAt);
    const datePart = `${stamp.getFullYear()}-${String(stamp.getMonth() + 1).padStart(2, "0")}-${String(stamp.getDate()).padStart(2, "0")}`;
    const timePart = `${String(stamp.getHours()).padStart(2, "0")}-${String(stamp.getMinutes()).padStart(2, "0")}`;
    anchor.href = url;
    anchor.download = `Live Replay ${datePart} ${timePart}.webm`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return (
    <section className="studio-panel space-y-3 rounded-lg border border-[#2e3645] p-3.5">
      <div className="flex items-center justify-between border-b border-[#2a313f] pb-2">
        <div><h3 className="text-[12px] font-semibold text-white">Instant Replay Buffer</h3><p className="mt-0.5 text-[9px] text-[#8490a3]">Rolling, self-contained Program clips · 12-second segments</p></div>
        <span className={`rounded px-2 py-1 text-[9px] font-bold ${active ? "bg-[#173b2c] text-[#8fd9b2]" : "bg-[#252b35] text-[#8b96a8]"}`}>{active ? "BUFFERING" : "STANDBY"}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 text-[9px] leading-relaxed text-[#9aa6b8]">{message}</div>
        {active ? <button type="button" onClick={stop} className="flex h-8 shrink-0 items-center gap-1.5 rounded border border-[#75404a] px-2.5 text-[10px] text-[#f0b8bd]"><CircleStop className="h-3.5 w-3.5" /> Stop</button> :
          <button type="button" onClick={start} className="flex h-8 shrink-0 items-center gap-1.5 rounded bg-[#285f4c] px-2.5 text-[10px] font-semibold text-white"><Radio className="h-3.5 w-3.5" /> Start Buffer</button>}
      </div>
      <div className="flex items-center justify-between border-t border-[#293343] pt-2 text-[9px] text-[#78869a]">
        <span>{segments.length}/{MAX_SEGMENTS} clips retained</span><span>{(bufferBytes / (1024 * 1024)).toFixed(1)} MB / 100 MB</span>
      </div>
      {segments.length > 0 ? <div className="space-y-1.5">
        {[...segments].reverse().map((segment, index) => <div key={segment.id} className="flex items-center justify-between gap-2 rounded border border-[#303949] bg-[#11161e] px-2.5 py-2">
          <div className="min-w-0 font-sans"><div className="text-[11px] font-medium text-[#dbe2ed]">{index === 0 ? "Latest replay" : `Replay ${index + 1}`} · {segment.durationSeconds}s</div><div className="text-[9.5px] text-[#7d8a9d]">{(segment.blob.size / (1024 * 1024)).toFixed(1)} MB · {new Date(segment.createdAt).toLocaleTimeString()}</div></div>
          <button type="button" onClick={() => save(segment)} className="flex h-7 shrink-0 items-center gap-1 rounded border border-[#3b4b61] px-2 text-[9px] text-[#c8d4e5]"><Download className="h-3 w-3" /> Save</button>
        </div>)}
      </div> : <div className="rounded border border-dashed border-[#344054] py-5 text-center text-[9px] text-[#758398]"><RotateCcw className="mx-auto mb-1.5 h-4 w-4" />No replay clips yet</div>}
      <p className="text-[8px] leading-relaxed text-[#69778b]">Replay clips are stored in memory and are cleared when Live Studio closes. The buffer is capped at five clips and 100 MB. This browser-based replay capture is separate from the main recording.</p>
    </section>
  );
}
