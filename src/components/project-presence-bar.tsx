"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { normalizePresenceState, type PresenceParticipant } from "@/lib/collaboration-engine";

export function ProjectPresenceBar({
  projectId,
  userId,
  displayName,
  activity = "Editing",
}: {
  projectId: string;
  userId: string;
  displayName: string;
  activity?: string;
}) {
  const [participants, setParticipants] = useState<PresenceParticipant[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!projectId || !userId) return;
    const supabase = createClient();
    const channel = supabase.channel(`project:${projectId}:presence`, {
      config: { presence: { key: userId } },
    });

    const sync = () => {
      const state = channel.presenceState<Partial<PresenceParticipant>>();
      setParticipants(normalizePresenceState(state));
    };

    channel
      .on("presence", { event: "sync" }, sync)
      .on("presence", { event: "join" }, sync)
      .on("presence", { event: "leave" }, sync)
      .subscribe(async status => {
        if (status === "SUBSCRIBED") {
          setConnected(true);
          await channel.track({
            userId,
            displayName: displayName || "Collaborator",
            activity,
            lastSeenMs: Date.now(),
          });
        } else {
          setConnected(false);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [projectId, userId, displayName, activity]);

  if (!projectId) return null;

  return (
    <div className="inline-flex items-center gap-2 rounded-md border border-white/[0.08] bg-[rgba(8,8,12,0.68)] px-2.5 py-1 text-[11px]">
      <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-white/[0.11]"}`} />
      <div className="flex -space-x-1.5">
        {participants.slice(0, 5).map(p => (
          <div
            key={p.userId}
            title={`${p.displayName} · ${p.activity}`}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-white/[0.08] bg-[rgba(18,18,24,0.58)] font-mono text-[9px] font-semibold text-white"
          >
            {p.displayName.slice(0, 1).toUpperCase()}
          </div>
        ))}
      </div>
      <span className="text-[#a1a1aa]">
        {participants.length > 0 ? `${participants.length} active` : connected ? "Live" : "Offline"}
      </span>
    </div>
  );
}
