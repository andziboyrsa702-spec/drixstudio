"use client";

import { useEffect, useRef, useState } from "react";
import { CircleStop, Download, Radio, RotateCcw } from "lucide-react";

type ReplaySegment = { id: number; blob: Blob; createdAt: number; durationSeconds: number };

const SEGMENT_SECONDS = 12;
const MAX_SEGMENTS = 5;
const MAX_BUFFER_BYTES = 100 * 1024 * 1024;

export function ReplayBufferPanel({ getProgramStream,onTake }: { getProgramStream: () => MediaStream;onTake:(blob:Blob,rate:number)=>void }) {
  const [speed,setSpeed]=useState(1);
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
    <section className="glass-panel space-y-3 rounded-xl p-3.5">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
        <div>
          <h3 className="text-[12px] font-semibold text-[#f5f5f7]">Instant Replay Buffer</h3>
          <p className="mt-0.5 text-[10px] text-[#a1a1aa]">Rolling Program clips · 12-second segments</p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${active ? "border border-[#30d158]/30 bg-[rgba(48,209,88,0.14)] text-[#30d158]" : "border border-white/[0.1] bg-white/[0.05] text-[#a1a1aa]"}`}>{active ? "BUFFERING" : "STANDBY"}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 text-[10px] leading-relaxed text-[#a1a1aa]">{message}</div>
        {active ? (
          <button type="button" onClick={stop} className="flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-[#ff3746]/40 bg-[rgba(209,26,42,0.14)] px-2.5 text-[10.5px] font-medium text-[#ff453a] hover:bg-[rgba(209,26,42,0.22)] cursor-pointer"><CircleStop className="h-3.5 w-3.5" /> Stop</button>
        ) : (
          <button type="button" onClick={start} className="flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.08] px-2.5 text-[10.5px] font-medium text-[#f5f5f7] hover:bg-white/[0.14] cursor-pointer"><Radio className="h-3.5 w-3.5" /> Start Buffer</button>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-[10px] text-[#71717a]">
        <span>{segments.length}/{MAX_SEGMENTS} clips retained</span><span className="font-mono">{(bufferBytes / (1024 * 1024)).toFixed(1)} MB / 100 MB</span>
      </div>
      <label className="flex gap-2 text-xs items-center">Replay speed <select className="bg-[#15161b] rounded p-1" value={speed} onChange={e=>setSpeed(+e.target.value)}>{[.25,.5,1,2].map(s=><option key={s} value={s}>{s}×</option>)}</select> (video only, live audio continues)</label>
      {segments.length > 0 ? (
        <div className="space-y-1.5">
          {[...segments].reverse().map((segment, index) => (
            <div key={segment.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2">
              <div className="min-w-0"><div className="text-[11px] font-medium text-[#f5f5f7]">{index === 0 ? "Latest replay" : `Replay ${index + 1}`} · {segment.durationSeconds}s</div><div className="font-mono text-[9.5px] text-[#a1a1aa]">{(segment.blob.size / (1024 * 1024)).toFixed(1)} MB · {new Date(segment.createdAt).toLocaleTimeString()}</div></div>
              <button type="button" onClick={()=>onTake(segment.blob,speed)} className="rounded border border-white/15 px-2 py-1 text-xs">Take</button><button type="button" onClick={() => save(segment)} className="flex h-7 shrink-0 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.05] px-2 text-[10px] font-medium text-[#f5f5f7] hover:bg-white/[0.1] cursor-pointer"><Download className="h-3 w-3" /> Save</button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-white/[0.1] py-4 text-center text-[10px] text-[#71717a]"><RotateCcw className="mx-auto mb-1.5 h-3.5 w-3.5" />No replay clips yet</div>
      )}
      <p className="text-[9.5px] leading-relaxed text-[#71717a]">Clips stay in memory until Live Studio closes (max 5 clips / 100 MB).</p>
    </section>
  );
}
