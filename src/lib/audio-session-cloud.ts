// Saves Audio Studio sessions into the project's private storage folder, so a
// session can be reopened on another device. Uses the existing bucket policies:
// project members can read, owners and editors can write.
import type { SupabaseClient } from "@supabase/supabase-js";

export type CloudTrack = { trackId?: string; assetId?: string; localAudioKey?: string; cloudPath?: string };
export type CloudSession = { savedTracks?: CloudTrack[] };

const BUCKET = "project-media";
const folder = (projectId: string) => `${projectId}/audio-sessions`;

export async function saveCloudSession<T extends CloudSession>(
  supabase: SupabaseClient,
  projectId: string,
  session: T,
  localAudio: (track: CloudTrack) => Blob | null
): Promise<void> {
  const bucket = supabase.storage.from(BUCKET);
  const savedTracks: CloudTrack[] = [];
  for (const track of session.savedTracks ?? []) {
    const audio = track.assetId ? null : localAudio(track);
    if (!audio) { savedTracks.push(track); continue; }
    // Audio that only exists in this browser is uploaded alongside the session.
    const cloudPath = `${folder(projectId)}/audio/${track.trackId}.wav`;
    const { error } = await bucket.upload(cloudPath, audio, { contentType: "audio/wav", upsert: true });
    if (error) throw new Error(error.message);
    savedTracks.push({ ...track, cloudPath });
  }
  const body = new Blob([JSON.stringify({ ...session, savedTracks })], { type: "application/json" });
  // A dated copy is kept as version history; latest.json is what "Open saved" reads.
  for (const name of [`${Date.now()}.json`, "latest.json"]) {
    const { error } = await bucket.upload(`${folder(projectId)}/${name}`, body, { contentType: "application/json", upsert: true });
    if (error) throw new Error(error.message);
  }
}

export async function loadCloudSession<T extends CloudSession>(
  supabase: SupabaseClient,
  projectId: string,
  storeAudio: (key: string, blob: Blob) => Promise<void>
): Promise<T> {
  const bucket = supabase.storage.from(BUCKET);
  // A fresh signed URL avoids a cached copy of latest.json.
  const signed = await bucket.createSignedUrl(`${folder(projectId)}/latest.json`, 60);
  if (signed.error || !signed.data) throw new Error("No saved session found for this project.");
  const response = await fetch(signed.data.signedUrl, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not download the saved session.");
  const session = (await response.json()) as T;
  for (const track of session.savedTracks ?? []) {
    if (!track.cloudPath) continue;
    const { data, error } = await bucket.download(track.cloudPath);
    if (error || !data) throw new Error("Could not download the session audio.");
    track.localAudioKey = `cloud-${track.trackId}`;
    await storeAudio(track.localAudioKey, data);
  }
  return session;
}
