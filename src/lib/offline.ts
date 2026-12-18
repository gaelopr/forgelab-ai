"use client";

/**
 * Device-side storage for offline study.
 * IndexedDB holds downloaded paths, notes, project drafts and the persistent
 * outbox. Service-worker caches hold only the app shell and explicitly saved
 * offline pages. Private pages are cleared on sign-out.
 */

const DB_NAME = "openlearn";
const DB_VERSION = 2;

export interface DownloadRecord {
  pathId: string;
  title: string;
  size: number;
  downloadedAt: number;
  payload: unknown;
}

export interface OutboxItem {
  id?: number;
  /** Stable event id used by the server to skip repeated deliveries. */
  eventId?: string;
  kind?: "progress" | "reflection" | "review";
  milestoneId: string;
  pathId: string;
  projectId: string;
  status: "in_progress" | "completed";
  score: number;
  evidence: string;
  reflection: string;
  updatedAt: number;
  attempts?: number;
  nextAttemptAt?: number;
  lastError?: string;
  // Review fields.
  grade?: "again" | "hard" | "good" | "easy";
  confidence?: number;
  correct?: boolean | null;
  reviewedAt?: number;
}

export interface LocalDraft {
  projectId: string;
  files: { name: string; content: string }[];
  updatedAt: number;
  syncedAt?: number;
}

export interface LocalNote {
  key: string;
  pathId: string;
  milestoneId: string;
  text: string;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const storeNames = request.transaction?.objectStoreNames;
      if (!storeNames?.contains("downloads")) {
        db.createObjectStore("downloads", { keyPath: "pathId" });
      }
      if (!storeNames?.contains("outbox")) {
        db.createObjectStore("outbox", { keyPath: "id", autoIncrement: true });
      }
      if (!storeNames?.contains("drafts")) {
        db.createObjectStore("drafts", { keyPath: "projectId" });
      }
      if (!storeNames?.contains("notes")) {
        db.createObjectStore("notes", { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    let result: T;
    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

// ---------------------------------------------------------------------------
// Downloads
// ---------------------------------------------------------------------------

export async function saveDownload(record: DownloadRecord): Promise<void> {
  await tx("downloads", "readwrite", (store) => store.put(record));
}

export async function listDownloads(): Promise<DownloadRecord[]> {
  const all = await tx<DownloadRecord[]>("downloads", "readonly", (store) => store.getAll());
  return all.sort((a, b) => b.downloadedAt - a.downloadedAt);
}

export async function getDownload(pathId: string): Promise<DownloadRecord | undefined> {
  return await tx<DownloadRecord | undefined>("downloads", "readonly", (store) => store.get(pathId));
}

export async function deleteDownload(pathId: string): Promise<void> {
  await tx("downloads", "readwrite", (store) => store.delete(pathId));
}

// ---------------------------------------------------------------------------
// Project drafts and offline notes
// ---------------------------------------------------------------------------

export async function getLocalDraft(projectId: string): Promise<LocalDraft | null> {
  try {
    const record = await tx<LocalDraft | undefined>("drafts", "readonly", (store) =>
      store.get(projectId),
    );
    if (record && Array.isArray(record.files) && record.files.length) return record;
  } catch {
    // Fall through to the older localStorage copy.
  }
  try {
    const raw = window.localStorage.getItem(`openlearn:workspace:${projectId}`);
    if (!raw) return null;
    const data = JSON.parse(raw) as unknown;
    if (Array.isArray(data) && data.length) {
      return { projectId, files: data as { name: string; content: string }[], updatedAt: 0 };
    }
    if (data && typeof data === "object") {
      const record = data as { files?: { name: string; content: string }[]; updatedAt?: number };
      if (Array.isArray(record.files) && record.files.length) {
        const migrated = {
          projectId,
          files: record.files,
          updatedAt: Number(record.updatedAt) || 0,
        };
        await saveLocalDraft(migrated);
        return migrated;
      }
    }
  } catch {
    // A damaged local copy must not stop the workspace.
  }
  return null;
}

export async function saveLocalDraft(draft: LocalDraft): Promise<void> {
  await tx("drafts", "readwrite", (store) => store.put(draft));
  try {
    window.localStorage.removeItem(`openlearn:workspace:${draft.projectId}`);
  } catch {
    // Removing the migrated copy is optional.
  }
}

export async function deleteLocalDraft(projectId: string): Promise<void> {
  await tx("drafts", "readwrite", (store) => store.delete(projectId));
}

export async function listLocalNotes(pathId: string): Promise<LocalNote[]> {
  const all = await tx<LocalNote[]>("notes", "readonly", (store) => store.getAll());
  return all.filter((note) => note.pathId === pathId);
}

export async function saveLocalNote(note: Omit<LocalNote, "key">): Promise<LocalNote> {
  const record: LocalNote = { ...note, key: `${note.pathId}:${note.milestoneId}` };
  await tx("notes", "readwrite", (store) => store.put(record));
  return record;
}

// ---------------------------------------------------------------------------
// Outbox
// ---------------------------------------------------------------------------

function newEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function queueProgress(item: OutboxItem): Promise<void> {
  const record: OutboxItem = {
    ...item,
    eventId: item.eventId || newEventId(),
    attempts: 0,
    nextAttemptAt: 0,
  };
  await tx("outbox", "readwrite", (store) => store.add(record));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("openlearn:outbox"));
  }
}

export async function queueReview(input: {
  itemId: string;
  grade: "again" | "hard" | "good" | "easy";
  confidence: number;
  correct: boolean | null;
}): Promise<void> {
  const now = Date.now();
  await queueProgress({
    kind: "review",
    milestoneId: input.itemId,
    pathId: "",
    projectId: "",
    status: "in_progress",
    score: 0,
    evidence: "",
    reflection: "",
    updatedAt: now,
    reviewedAt: now,
    grade: input.grade,
    confidence: input.confidence,
    correct: input.correct,
  });
}

export async function listOutbox(): Promise<OutboxItem[]> {
  const all = await tx<OutboxItem[]>("outbox", "readonly", (store) => store.getAll());
  return all.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

export async function clearOutboxItem(id: number): Promise<void> {
  await tx("outbox", "readwrite", (store) => store.delete(id));
}

async function updateOutboxItem(item: OutboxItem): Promise<void> {
  await tx("outbox", "readwrite", (store) => store.put(item));
}

/**
 * Push project drafts saved on this device to the account. Conflicts keep the
 * local copy and let the workspace show the newer server copy on next open.
 */
export async function syncLocalDrafts(): Promise<{ synced: number; conflicts: number; failed: number }> {
  const result = { synced: 0, conflicts: 0, failed: 0 };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return result;
  let drafts: LocalDraft[] = [];
  try {
    drafts = await tx<LocalDraft[]>("drafts", "readonly", (store) => store.getAll());
  } catch {
    return result;
  }
  for (const draft of drafts) {
    if (!draft.projectId || !Array.isArray(draft.files) || !draft.files.length) continue;
    if (draft.syncedAt && draft.syncedAt >= draft.updatedAt) continue;
    try {
      const response = await fetch("/api/project/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: draft.projectId,
          files: draft.files,
          updatedAt: draft.updatedAt || Date.now(),
        }),
      });
      if (!response.ok) {
        result.failed += 1;
        continue;
      }
      const data = (await response.json()) as { applied?: boolean; conflict?: boolean; updatedAt?: number };
      if (data.conflict) {
        result.conflicts += 1;
        continue;
      }
      if (data.applied) {
        await tx("drafts", "readwrite", (store) =>
          store.put({ ...draft, syncedAt: Date.now() }),
        );
        result.synced += 1;
      }
    } catch {
      result.failed += 1;
    }
  }
  return result;
}

export async function pendingCount(): Promise<number> {
  try {
    return (await listOutbox()).length;
  } catch {
    return 0;
  }
}

export interface SyncResult {
  sent: number;
  applied: number;
  conflicts: number;
  failed: number;
  duplicates: number;
}

function backoffMs(attempts: number): number {
  return Math.min(30 * 60 * 1000, 30 * 1000 * Math.pow(2, Math.min(attempts, 6)));
}

/**
 * Send outbox items in order. Failures use exponential backoff and stay in the
 * outbox. A successful response removes only the item that was sent.
 */
export async function syncOutbox(): Promise<SyncResult> {
  const items = await listOutbox();
  const result: SyncResult = { sent: 0, applied: 0, conflicts: 0, failed: 0, duplicates: 0 };
  if (!items.length) return result;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    result.failed = items.length;
    return result;
  }

  const now = Date.now();
  for (const item of items) {
    if ((item.nextAttemptAt ?? 0) > now) continue;
    result.sent += 1;
    try {
      const response = await fetch("/api/progress/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ ...item, eventId: item.eventId || newEventId() }] }),
      });
      if (!response.ok) {
        const attempts = (item.attempts ?? 0) + 1;
        await updateOutboxItem({
          ...item,
          eventId: item.eventId || newEventId(),
          attempts,
          nextAttemptAt: Date.now() + backoffMs(attempts),
          lastError: `HTTP ${response.status}`,
        });
        result.failed += 1;
        continue;
      }
      const data = (await response.json()) as {
        applied?: number;
        conflicts?: number;
        duplicates?: number;
      };
      result.applied += data.applied ?? 0;
      result.conflicts += data.conflicts ?? 0;
      result.duplicates += data.duplicates ?? 0;
      if (item.id !== undefined) await clearOutboxItem(item.id);
    } catch {
      const attempts = (item.attempts ?? 0) + 1;
      void updateOutboxItem({
        ...item,
        eventId: item.eventId || newEventId(),
        attempts,
        nextAttemptAt: Date.now() + backoffMs(attempts),
        lastError: "network",
      }).catch(() => undefined);
      result.failed += 1;
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("openlearn:sync", { detail: result }));
  }
  return result;
}

/** Clear all local educational data for this browser profile (sign-out/delete). */
export async function clearAllLocalData(): Promise<void> {
  try {
    await new Promise<void>((resolve) => {
      if (typeof indexedDB === "undefined") return resolve();
      const request = indexedDB.deleteDatabase(DB_NAME);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    });
  } catch {
    // Continue with the other stores.
  }
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("openlearn:")) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Private browsing may block localStorage.
  }
  try {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith("openlearn-private")).map((name) => caches.delete(name)),
      );
    }
  } catch {
    // Cache Storage may be unavailable.
  }
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_PRIVATE_DATA" });
  } catch {
    // Service worker may not be active.
  }
}

/** Delete one cached offline page when its download is removed. */
export async function deleteCachedOfflinePage(pathId: string): Promise<void> {
  try {
    if ("caches" in window) {
      const cache = await caches.open("openlearn-private-v3");
      await cache.delete(`/offline/read/${pathId}`);
    }
  } catch {
    // Cache Storage may be unavailable.
  }
}

/**
 * Ask the service worker to keep explicit offline pages for one path.
 * Resolves true only after the worker confirms the pages are cached.
 */
export function cacheUrls(urls: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      resolve(false);
      return;
    }
    const safe = urls.filter((url) => url.startsWith("/offline"));
    if (!safe.length) {
      resolve(false);
      return;
    }
    navigator.serviceWorker.ready
      .then((registration) => {
        const worker = registration.active;
        if (!worker) {
          resolve(false);
          return;
        }
        const channel = new MessageChannel();
        const timer = window.setTimeout(() => resolve(false), 8000);
        channel.port1.onmessage = (event) => {
          window.clearTimeout(timer);
          resolve(Boolean(event.data?.ok));
        };
        worker.postMessage({ type: "CACHE_URLS", urls: safe }, [channel.port2]);
      })
      .catch(() => resolve(false));
  });
}
