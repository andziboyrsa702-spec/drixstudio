/**
 * Crash-safe IndexedDB chunk buffer for In-Studio Podcast Recording.
 * If a browser tab crashes or refreshes mid-interview, the user can recover
 * every recorded second directly from local storage.
 */

const DB_NAME = "drix_podcast_recovery_v1";
const STORE_NAME = "chunks";
const META_KEY = "active_session_meta";

export type RecoveredRecordingMeta = {
  mimeType: string;
  startedAt: number;
  projectId: string;
  chunkCount: number;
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

export async function initRecoverySession(projectId: string, mimeType: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      const meta: RecoveredRecordingMeta = {
        mimeType,
        startedAt: Date.now(),
        projectId,
        chunkCount: 0
      };
      store.put(meta, META_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function appendRecoveryChunk(index: number, chunk: Blob): Promise<void> {
  if (typeof indexedDB === "undefined" || chunk.size === 0) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(chunk, `chunk_${String(index).padStart(6, "0")}`);
      const getReq = store.get(META_KEY);
      getReq.onsuccess = () => {
        const meta = (getReq.result ?? { mimeType: chunk.type, startedAt: Date.now(), projectId: "", chunkCount: 0 }) as RecoveredRecordingMeta;
        store.put({ ...meta, chunkCount: index + 1 }, META_KEY);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadRecoveryRecording(): Promise<{ meta: RecoveredRecordingMeta; blob: Blob } | null> {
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
        const metaIdx = keys.indexOf(META_KEY);
        if (metaIdx < 0) return resolve(null);
        const meta = vals[metaIdx] as RecoveredRecordingMeta;
        const blobs: Blob[] = [];
        for (let i = 0; i < keys.length; i++) {
          if (keys[i].startsWith("chunk_") && vals[i] instanceof Blob) {
            blobs.push(vals[i] as Blob);
          }
        }
        if (blobs.length === 0) return resolve(null);
        resolve({ meta, blob: new Blob(blobs, { type: meta.mimeType || "video/webm" }) });
      };
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function clearRecoveryRecording(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
