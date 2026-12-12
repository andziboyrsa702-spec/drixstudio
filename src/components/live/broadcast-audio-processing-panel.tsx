"use client";

export function BroadcastAudioProcessingPanel({
  threshold,
  ratio,
  highPassEnabled,
  onThresholdChange,
  onRatioChange,
  onHighPassChange
}: {
  threshold: number;
  ratio: number;
  highPassEnabled: boolean;
  onThresholdChange: (value: number) => void;
  onRatioChange: (value: number) => void;
  onHighPassChange: (value: boolean) => void;
}) {
  return (
    <section className="mt-3 space-y-2 rounded border border-[#303949] bg-[#11151b] p-2.5">
      <div className="flex items-center justify-between"><span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#c5cedb]">Broadcast processing</span><span className="text-[8px] text-[#7f8da1]">Post-mix bus</span></div>
      <label className="flex items-center gap-2 text-[9px] text-[#8994a5]"><input type="checkbox" checked={highPassEnabled} onChange={event => onHighPassChange(event.target.checked)} /> 80 Hz low-cut filter <span className="ml-auto text-[8px] text-[#718097]">Reduces rumble</span></label>
      <label className="block space-y-1"><span className="flex justify-between text-[9px] text-[#8994a5]"><span>Compressor threshold</span><span className="font-mono text-white">{threshold} dB</span></span><input type="range" min={-24} max={0} step={1} value={threshold} onChange={event => onThresholdChange(Number(event.target.value))} className="studio-slider w-full" /></label>
      <label className="block space-y-1"><span className="flex justify-between text-[9px] text-[#8994a5]"><span>Compressor ratio</span><span className="font-mono text-white">{ratio.toFixed(1)}:1</span></span><input type="range" min={1} max={12} step={0.5} value={ratio} onChange={event => onRatioChange(Number(event.target.value))} className="studio-slider w-full" /></label>
      <p className="text-[8px] leading-relaxed text-[#6f7d91]">The low-cut and compressor affect the shared broadcast mix sent to recording, RTMP and NDI. Always monitor with headphones and check for clipping before going live.</p>
    </section>
  );
}
