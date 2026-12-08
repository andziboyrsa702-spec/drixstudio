export type TusUploadParams = {
  supabaseUrl: string;
  accessToken: string;
  bucketName: string;
  objectPath: string;
  file: File;
  chunkSizeBytes?: number;
  signal?: AbortSignal;
  onProgress?: (uploadedBytes: number, totalBytes: number) => void;
};

function toBase64(value: string): string {
  if (typeof btoa === "function") {
    return btoa(unescape(encodeURIComponent(value)));
  }
  return Buffer.from(value, "utf8").toString("base64");
}

export function buildTusEndpoint(supabaseUrl: string): string {
  const clean = supabaseUrl.replace(/\/$/, "");
  return `${clean}/storage/v1/upload/resumable`;
}

export async function uploadResumableTus({
  supabaseUrl,
  accessToken,
  bucketName,
  objectPath,
  file,
  chunkSizeBytes = 6 * 1024 * 1024, // Supabase official TUS chunk size (6 MB)
  signal,
  onProgress
}: TusUploadParams): Promise<void> {
  const endpoint = buildTusEndpoint(supabaseUrl);
  const metadata = [
    `bucketName ${toBase64(bucketName)}`,
    `objectName ${toBase64(objectPath)}`,
    `contentType ${toBase64(file.type || "application/octet-stream")}`,
    `cacheControl ${toBase64("3600")}`
  ].join(",");

  const createRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Tus-Resumable": "1.0.0",
      "Upload-Length": String(file.size),
      "Upload-Metadata": metadata,
      "x-upsert": "false"
    },
    signal
  });

  if (!createRes.ok) {
    const text = (await createRes.text()).slice(0, 300);
    throw new Error(`Resumable upload initialization failed (${createRes.status}): ${text}`);
  }

  const locationHeader = createRes.headers.get("location");
  if (!locationHeader) {
    throw new Error("Resumable upload server did not return an upload URL.");
  }
  const uploadUrl = new URL(locationHeader, endpoint).toString();

  let offset = 0;
  onProgress?.(0, file.size);

  while (offset < file.size) {
    if (signal?.aborted) {
      throw new DOMException("Upload cancelled by user.", "AbortError");
    }
    const end = Math.min(file.size, offset + chunkSizeBytes);
    const chunk = file.slice(offset, end);

    let attempts = 0;
    let patched = false;
    while (!patched && attempts < 3) {
      attempts += 1;
      const patchRes = await fetch(uploadUrl, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Tus-Resumable": "1.0.0",
          "Upload-Offset": String(offset),
          "Content-Type": "application/offset+octet-stream"
        },
        body: chunk,
        signal
      });

      if (patchRes.ok) {
        const nextOffset = Number(patchRes.headers.get("upload-offset"));
        offset = Number.isFinite(nextOffset) && nextOffset > offset ? nextOffset : end;
        patched = true;
        onProgress?.(offset, file.size);
      } else if (attempts >= 3) {
        const detail = (await patchRes.text()).slice(0, 300);
        throw new Error(`Chunk upload failed at ${offset} bytes (${patchRes.status}): ${detail}`);
      } else {
        // Recover current offset via HEAD before retrying
        const headRes = await fetch(uploadUrl, {
          method: "HEAD",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Tus-Resumable": "1.0.0"
          },
          signal
        });
        if (headRes.ok) {
          const serverOffset = Number(headRes.headers.get("upload-offset"));
          if (Number.isFinite(serverOffset)) offset = serverOffset;
        }
      }
    }
  }
}
