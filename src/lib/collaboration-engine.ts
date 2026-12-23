// Pure real-time collaboration & conflict-detection helpers.

export type PresenceParticipant = {
  userId: string;
  displayName: string;
  avatarUrl?: string | null;
  activity: string;
  lastSeenMs: number;
};

export function normalizePresenceState(
  rawState: Record<string, Array<Partial<PresenceParticipant>>>,
  nowMs = Date.now(),
  staleAfterMs = 90_000
): PresenceParticipant[] {
  const byUser = new Map<string, PresenceParticipant>();
  for (const entries of Object.values(rawState)) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const userId = typeof entry.userId === "string" && entry.userId.trim() ? entry.userId.trim() : "";
      if (!userId) continue;
      const lastSeenMs = typeof entry.lastSeenMs === "number" && Number.isFinite(entry.lastSeenMs) ? entry.lastSeenMs : nowMs;
      if (nowMs - lastSeenMs > staleAfterMs) continue;
      const existing = byUser.get(userId);
      if (!existing || lastSeenMs >= existing.lastSeenMs) {
        byUser.set(userId, {
          userId,
          displayName: typeof entry.displayName === "string" && entry.displayName.trim() ? entry.displayName.trim().slice(0, 60) : "Collaborator",
          avatarUrl: entry.avatarUrl ?? null,
          activity: typeof entry.activity === "string" && entry.activity.trim() ? entry.activity.trim().slice(0, 60) : "Viewing",
          lastSeenMs,
        });
      }
    }
  }
  return Array.from(byUser.values()).sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export type VersionConflictCheck = {
  hasConflict: boolean;
  localVersion: number;
  remoteVersion: number;
  recommendation: "safe_to_save" | "reload_and_merge";
  message: string;
};

export function detectVersionConflict(
  localVersion: number,
  remoteVersion: number
): VersionConflictCheck {
  if (remoteVersion > localVersion) {
    return {
      hasConflict: true,
      localVersion,
      remoteVersion,
      recommendation: "reload_and_merge",
      message: `Remote version v${remoteVersion} is newer than your working copy (v${localVersion}). Reload before saving to avoid overwriting collaborator changes.`,
    };
  }
  return {
    hasConflict: false,
    localVersion,
    remoteVersion,
    recommendation: "safe_to_save",
    message: `Working copy v${localVersion} is up to date.`,
  };
}
