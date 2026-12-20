import fs from "node:fs/promises";

export type PodcastRenderJobStatus = "queued" | "downloading" | "rendering" | "mixing" | "done" | "error";

export type PodcastRenderJobRecord = {
  id: string;
  userId: string;
  projectId: string;
  status: PodcastRenderJobStatus;
  phaseLabel: string;
  currentSegment: number;
  totalSegments: number;
  percent: number;
  filename?: string;
  contentType?: string;
  outputPath?: string;
  workDir?: string;
  sizeBytes?: number;
  savedAssetId?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
};

type GlobalWithJobs = typeof globalThis & {
  __drixPodcastRenderJobs?: Map<string, PodcastRenderJobRecord>;
};

const MAX_JOBS = 40;
const JOB_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getStore(): Map<string, PodcastRenderJobRecord> {
  const g = globalThis as GlobalWithJobs;
  if (!g.__drixPodcastRenderJobs) {
    g.__drixPodcastRenderJobs = new Map();
  }
  return g.__drixPodcastRenderJobs;
}

export function cleanupExpiredPodcastRenderJobs() {
  const store = getStore();
  const now = Date.now();
  for (const [id, job] of store.entries()) {
    if (now - job.updatedAt > JOB_TTL_MS || store.size > MAX_JOBS) {
      if (job.workDir) {
        void fs.rm(job.workDir, { recursive: true, force: true }).catch(() => {});
      }
      store.delete(id);
    }
  }
}

export function createPodcastRenderJob(input: {
  id: string;
  userId: string;
  projectId: string;
  totalSegments: number;
}): PodcastRenderJobRecord {
  cleanupExpiredPodcastRenderJobs();
  const now = Date.now();
  const job: PodcastRenderJobRecord = {
    id: input.id,
    userId: input.userId,
    projectId: input.projectId,
    status: "queued",
    phaseLabel: "Preparing render queue…",
    currentSegment: 0,
    totalSegments: Math.max(1, input.totalSegments),
    percent: 2,
    createdAt: now,
    updatedAt: now
  };
  getStore().set(job.id, job);
  return job;
}

export function updatePodcastRenderJob(
  id: string,
  patch: Partial<Omit<PodcastRenderJobRecord, "id" | "userId" | "projectId" | "createdAt">>
): PodcastRenderJobRecord | null {
  const store = getStore();
  const existing = store.get(id);
  if (!existing) return null;
  const updated: PodcastRenderJobRecord = {
    ...existing,
    ...patch,
    updatedAt: Date.now()
  };
  store.set(id, updated);
  return updated;
}

export function getPodcastRenderJob(id: string): PodcastRenderJobRecord | null {
  cleanupExpiredPodcastRenderJobs();
  return getStore().get(id) ?? null;
}

export function deletePodcastRenderJob(id: string) {
  const store = getStore();
  const job = store.get(id);
  if (job?.workDir) {
    void fs.rm(job.workDir, { recursive: true, force: true }).catch(() => {});
  }
  store.delete(id);
}
