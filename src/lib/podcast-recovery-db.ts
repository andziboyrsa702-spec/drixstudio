/**
 * Multi-session crash-safe IndexedDB chunk buffer for In-Studio Podcast Recording.
 * LOCAL RECOVERY ONLY — never overwrites unrecovered prior recordings when starting a new take.
 * Explicitly distinct from cloud backup (which requires uploading finalized media to project storage).
 */

const DB_NAME = "drix_podcast_recovery_v2";
const STORE_NAME = "sessions";

export type RecoveredRecordingMeta = {
  sessionId: string;
  mimeType: string;
  startedAt: number;
  updatedAt: number;
  projectId: string;
  chunkCount: number;
  totalBytes: number;
  storageKind: "local-indexeddb";
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

function metaKey(sessionId: string) {
  return `meta:${sessionId}`;
}

function chunkKey(sessionId: string, index: number) {
  return `chunk:${sessionId}:${String(index).padStart(6, "0")}`;
}

export async function initRecoverySession(
  projectId: string,
  mimeType: string,
  sessionId = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
): Promise<string> {
  if (typeof indexedDB === "undefined") return sessionId;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const now = Date.now();
      const meta: RecoveredRecordingMeta = {
        sessionId,
        mimeType,
        startedAt: now,
        updatedAt: now,
        projectId,
        chunkCount: 0,
        totalBytes: 0,
        storageKind: "local-indexeddb",
      };
      // Preserves all prior unrecovered sessions — NEVER calls store.clear()
      store.put(meta, metaKey(sessionId));
      store.put(sessionId, "latest_session_id");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
  return sessionId;
}

export async function appendRecoveryChunk(
  index: number,
  chunk: Blob,
  sessionId?: string
): Promise<void> {
  if (typeof indexedDB === "undefined" || chunk.size === 0) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const proceed = (sid: string) => {
        store.put(chunk, chunkKey(sid, index));
        const getReq = store.get(metaKey(sid));
        getReq.onsuccess = () => {
          const prev = (getReq.result ?? {
            sessionId: sid,
            mimeType: chunk.type || "video/webm",
            startedAt: Date.now(),
            updatedAt: Date.now(),
            projectId: "",
            chunkCount: 0,
            totalBytes: 0,
            storageKind: "local-indexeddb" as const,
          }) as RecoveredRecordingMeta;
          store.put(
            {
              ...prev,
              chunkCount: Math.max(prev.chunkCount, index + 1),
              totalBytes: (prev.totalBytes || 0) + chunk.size,
              updatedAt: Date.now(),
            },
            metaKey(sid)
          );
        };
      };
      if (sessionId) {
        proceed(sessionId);
      } else {
        const latestReq = store.get("latest_session_id");
        latestReq.onsuccess = () => {
          const sid = typeof latestReq.result === "string" ? latestReq.result : "default";
          proceed(sid);
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function listRecoverySessions(): Promise<RecoveredRecordingMeta[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();
      tx.oncomplete = () => {
        const keys = keysReq.result as string[];
        const vals = valsReq.result as unknown[];
        const out: RecoveredRecordingMeta[] = [];
        for (let i = 0; i < keys.length; i++) {
          if (String(keys[i]).startsWith("meta:") && vals[i] && typeof vals[i] === "object") {
            out.push(vals[i] as RecoveredRecordingMeta);
          }
        }
        resolve(out.sort((a, b) => b.updatedAt - a.updatedAt));
      };
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadRecoveryRecording(
  sessionId?: string
): Promise<{ meta: RecoveredRecordingMeta; blob: Blob } | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();
      tx.oncomplete = () => {
        const keys = keysReq.result as string[];
        const vals = valsReq.result as unknown[];
        let targetId = sessionId;
        if (!targetId) {
          const latestIdx = keys.indexOf("latest_session_id");
          targetId = latestIdx >= 0 && typeof vals[latestIdx] === "string" ? (vals[latestIdx] as string) : undefined;
        }
        if (!targetId) {
          const firstMetaKey = keys.find(k => String(k).startsWith("meta:"));
          targetId = firstMetaKey ? String(firstMetaKey).slice(5) : undefined;
        }
        if (!targetId) return resolve(null);

        const mIdx = keys.indexOf(metaKey(targetId));
        if (mIdx < 0) return resolve(null);
        const meta = vals[mIdx] as RecoveredRecordingMeta;
        const prefix = `chunk:${targetId}:`;
        const parts: Array<{ key: string; blob: Blob }> = [];
        for (let i = 0; i < keys.length; i++) {
          const k = String(keys[i]);
          if (k.startsWith(prefix) && vals[i] instanceof Blob) {
            parts.push({ key: k, blob: vals[i] as Blob });
          }
        }
        parts.sort((a, b) => a.key.localeCompare(b.key));
        if (parts.length === 0) return resolve(null);
        resolve({
          meta,
          blob: new Blob(
            parts.map(p => p.blob),
            { type: meta.mimeType || "video/webm" }
          ),
        });
      };
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function clearRecoveryRecording(sessionId?: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      if (!sessionId) {
        const latestReq = store.get("latest_session_id");
        latestReq.onsuccess = () => {
          const sid = typeof latestReq.result === "string" ? latestReq.result : "";
          if (!sid) return;
          const keysReq = store.getAllKeys();
          keysReq.onsuccess = () => {
            for (const key of keysReq.result) {
              const k = String(key);
              if (k === metaKey(sid) || k.startsWith(`chunk:${sid}:`)) store.delete(key);
            }
          };
        };
      } else {
        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
          for (const key of keysReq.result) {
            const k = String(key);
            if (k === metaKey(sessionId) || k.startsWith(`chunk:${sessionId}:`)) store.delete(key);
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getLocalStorageQuota(): Promise<{ usedBytes: number; quotaBytes: number; pct: number } | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  try {
    const est = await navigator.storage.estimate();
    const usedBytes = est.usage ?? 0;
    const quotaBytes = est.quota ?? 0;
    if (!quotaBytes) return null;
    return { usedBytes, quotaBytes, pct: Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) };
  } catch {
    return null;
  }
}
