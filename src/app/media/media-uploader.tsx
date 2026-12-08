"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { UploadCloud } from "lucide-react";

type Project = { id: string; name: string };
type Props = { projects: Project[]; userId: string };

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set([
  "video/mp4", "video/quicktime", "video/webm", "video/x-m4v",
  "audio/mpeg", "audio/mp4", "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm",
  "image/jpeg", "image/png", "image/webp", "image/gif"
]);
const ACCEPT_ATTRIBUTE = [...ACCEPTED_MIME_TYPES].join(",");

function safeFilename(name: string) {
  const cleaned = name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-140);
  return cleaned || "media-file";
}

function mediaType(mime: string): "video" | "audio" | "image" | "other" {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("image/")) return "image";
  return "other";
}

export function MediaUploader({ projects, userId }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function uploadFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    setMessage("");
    if (!selected.length) return;
    if (!projectId) {
      setError("Create a project before uploading media.");
      return;
    }
    const invalid = selected.find(file => !ACCEPTED_MIME_TYPES.has(file.type.toLowerCase()));
    if (invalid) {
      setError(`“${invalid.name}” is not a supported image, video or audio file.`);
      return;
    }
    const oversized = selected.find(file => file.size > MAX_FILE_BYTES);
    if (oversized) {
      setError(`“${oversized.name}” is larger than the current 100 MB per-file upload limit.`);
      return;
    }

    setBusy(true);
    const supabase = createClient();
    let uploadedCount = 0;
    try {
      for (const file of selected) {
        const objectPath = `${projectId}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
        const { error: uploadError } = await supabase.storage.from("project-media").upload(objectPath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false
        });
        if (uploadError) throw new Error(`Upload failed for ${file.name}: ${uploadError.message}`);

        const { error: metadataError } = await supabase.from("media_assets").insert({
          project_id: projectId,
          uploaded_by: userId,
          bucket_id: "project-media",
          object_path: objectPath,
          original_filename: file.name,
          media_type: mediaType(file.type),
          mime_type: file.type,
          size_bytes: file.size
        });

        if (metadataError) {
          await supabase.storage.from("project-media").remove([objectPath]);
          throw new Error(`The file uploaded but its library record could not be saved: ${metadataError.message}`);
        }
        uploadedCount += 1;
      }
      setMessage(`${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded to the media library.`);
      router.refresh();
    } catch (cause) {
      if (uploadedCount > 0) {
        setMessage(`${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded before the next file failed.`);
        router.refresh();
      }
      setError(cause instanceof Error ? cause.message : "An unexpected upload error occurred.");
    } finally {
      setBusy(false);
    }
  }

  if (!projects.length) {
    return <div className="media-empty-note">Create a project first. Media is stored inside a project so access stays organised and private.</div>;
  }

  return (
    <section className="media-upload-panel">
      <div className="media-upload-heading"><span className="media-upload-icon"><UploadCloud size={20}/></span><div><h2>Upload source media</h2><p>Add video, audio and image files to a project.</p></div></div>
      <div className="media-upload-controls">
        <label className="media-project-select">Destination project
          <select value={projectId} onChange={event => setProjectId(event.target.value)}>
            {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
        </label>
        <button className="primary-button media-pick-button" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          <UploadCloud size={16}/>{busy ? "Uploading…" : "Choose files"}
        </button>
        <input ref={inputRef} className="visually-hidden" type="file" accept={ACCEPT_ATTRIBUTE} multiple onChange={uploadFiles} disabled={busy}/>
      </div>
      <p className="media-upload-hint">Images, video and audio · Maximum 100 MB per file in this first upload release. Larger/resumable uploads are planned.</p>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
    </section>
  );
}
