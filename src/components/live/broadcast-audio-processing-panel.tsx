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
    <section className="mt-2.5 space-y-2 rounded-lg border border-white/[0.08] bg-white/[0.03] p-2.5">
      <div className="flex items-center justify-between"><span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#f5f5f7]">Broadcast processing</span><span className="text-[9px] text-[#a1a1aa]">Post-mix bus</span></div>
      <label className="flex items-center gap-2 text-[10px] text-[#a1a1aa] cursor-pointer"><input type="checkbox" checked={highPassEnabled} onChange={event => onHighPassChange(event.target.checked)} className="accent-[#d11a2a]" /> 80 Hz low-cut filter <span className="ml-auto text-[9px] text-[#71717a]">Reduces rumble</span></label>
      <label className="block space-y-1"><span className="flex justify-between text-[10px] text-[#a1a1aa]"><span>Compressor threshold</span><span className="font-mono text-[#f5f5f7]">{threshold} dB</span></span><input type="range" min={-24} max={0} step={1} value={threshold} onChange={event => onThresholdChange(Number(event.target.value))} className="studio-slider w-full" /></label>
      <label className="block space-y-1"><span className="flex justify-between text-[10px] text-[#a1a1aa]"><span>Compressor ratio</span><span className="font-mono text-[#f5f5f7]">{ratio.toFixed(1)}:1</span></span><input type="range" min={1} max={12} step={0.5} value={ratio} onChange={event => onRatioChange(Number(event.target.value))} className="studio-slider w-full" /></label>
      <p className="text-[9px] leading-relaxed text-[#71717a]">Applies to the shared broadcast mix sent to recording, RTMP and NDI.</p>
    </section>
  );
}
