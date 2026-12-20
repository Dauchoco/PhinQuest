import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppSettings, Attempt, Lesson, Sentence, StoredVideo } from './schema';
import { PRESETS } from '../scoring/formula';

export const DB_NAME = 'luyen-noi';
export const DB_VERSION = 1;

interface AppDB extends DBSchema {
  lessons: { key: string; value: Lesson };
  videos: { key: string; value: StoredVideo };
  sentences: { key: string; value: Sentence; indexes: { lessonId: string } };
  attempts: { key: string; value: Attempt; indexes: { lessonId: string; createdAt: number; status: string } };
  recordings: { key: string; value: Blob };
  pendingAudio: { key: string; value: Blob };
  settings: { key: string; value: AppSettings };
}

export const DEFAULT_SETTINGS: AppSettings = {
  engine: 'local',
  azureKey: '', azureRegion: '', formula: PRESETS.beginner,
  lastBackupAt: null, lastDataChangeAt: null, setupDone: false,
};

const SETTINGS_KEY = 'app';
let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null;

export function openAppDb(): Promise<IDBPDatabase<AppDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AppDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Mỗi lần nâng DB_VERSION thêm một khối `if (oldVersion < N)` — không bao giờ xoá khối cũ.
        if (oldVersion < 1) {
          db.createObjectStore('lessons', { keyPath: 'id' });
          db.createObjectStore('videos', { keyPath: 'id' });
          const s = db.createObjectStore('sentences', { keyPath: 'id' });
          s.createIndex('lessonId', 'lessonId');
          const a = db.createObjectStore('attempts', { keyPath: 'id' });
          a.createIndex('lessonId', 'lessonId');
          a.createIndex('createdAt', 'createdAt');
          a.createIndex('status', 'status');
          db.createObjectStore('recordings');
          db.createObjectStore('pendingAudio');
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

/** Đóng kết nối (dùng trong test và trước khi khôi phục sao lưu). */
export async function closeAppDb(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

async function touchData(): Promise<void> {
  await saveSettings({ lastDataChangeAt: Date.now() });
}

// ---- Bài ----
export async function saveLesson(l: Lesson): Promise<void> {
  await (await openAppDb()).put('lessons', l);
  await touchData();
}
export async function getLesson(id: string): Promise<Lesson | undefined> {
  return (await openAppDb()).get('lessons', id);
}
export async function listLessons(): Promise<Lesson[]> {
  return (await openAppDb()).getAll('lessons');
}
export async function deleteLesson(id: string): Promise<void> {
  const db = await openAppDb();
  const lesson = await db.get('lessons', id);
  const tx = db.transaction(['lessons', 'videos', 'sentences', 'attempts', 'recordings', 'pendingAudio'], 'readwrite');
  // Video có thể dùng chung cho nhiều bài (cùng một file): chỉ xoá khi không bài nào khác dùng.
  if (lesson?.videoId) {
    const others = (await tx.objectStore('lessons').getAll()).some((l) => l.id !== id && l.videoId === lesson.videoId);
    if (!others) await tx.objectStore('videos').delete(lesson.videoId);
  }
  for (const key of await tx.objectStore('sentences').index('lessonId').getAllKeys(id)) {
    await tx.objectStore('sentences').delete(key);
  }
  for (const a of await tx.objectStore('attempts').index('lessonId').getAll(id)) {
    if (a.recordingId) await tx.objectStore('recordings').delete(a.recordingId);
    await tx.objectStore('pendingAudio').delete(a.id);
    await tx.objectStore('attempts').delete(a.id);
  }
  await tx.objectStore('lessons').delete(id);
  await tx.done;
  await touchData();
}

// ---- Video ----
export async function saveVideo(v: StoredVideo): Promise<void> {
  await (await openAppDb()).put('videos', v);
}
export async function getVideo(id: string): Promise<StoredVideo | undefined> {
  return (await openAppDb()).get('videos', id);
}
export async function deleteVideo(id: string): Promise<void> {
  await (await openAppDb()).delete('videos', id);
}
/** Id video đã lưu trùng file này (cùng tên, cỡ, ngày sửa), nếu có. */
export async function findSameVideo(m: { fileName: string; size: number; lastModified: number }): Promise<string | undefined> {
  let cursor = await (await openAppDb()).transaction('videos').store.openCursor();
  while (cursor) {
    const v = cursor.value;
    if (v.fileName === m.fileName && v.size === m.size && v.lastModified === m.lastModified) return v.id;
    cursor = await cursor.continue();
  }
  return undefined;
}
export async function listVideoIds(): Promise<string[]> {
  return (await openAppDb()).getAllKeys('videos');
}

// ---- Câu ----
export async function replaceSentences(lessonId: string, list: Sentence[]): Promise<void> {
  const db = await openAppDb();
  const tx = db.transaction('sentences', 'readwrite');
  for (const key of await tx.store.index('lessonId').getAllKeys(lessonId)) await tx.store.delete(key);
  for (const s of list) await tx.store.put({ ...s, lessonId });
  await tx.done;
  await touchData();
}
export async function listSentences(lessonId: string): Promise<Sentence[]> {
  const list = await (await openAppDb()).getAllFromIndex('sentences', 'lessonId', lessonId);
  return list.sort((a, b) => a.order - b.order);
}

// ---- Lượt thử ----
export async function addAttempt(a: Attempt, recording: Blob | null, pendingWav: Blob | null): Promise<void> {
  const db = await openAppDb();
  const tx = db.transaction(['attempts', 'recordings', 'pendingAudio'], 'readwrite');
  if (recording && a.recordingId) await tx.objectStore('recordings').put(recording, a.recordingId);
  if (pendingWav) await tx.objectStore('pendingAudio').put(pendingWav, a.id);
  await tx.objectStore('attempts').put(a);
  await tx.done;
  await touchData();
}
export async function updateAttempt(a: Attempt): Promise<void> {
  await (await openAppDb()).put('attempts', a);
  await touchData();
}
export async function listAttempts(
  f: { lessonId?: string; since?: number; status?: Attempt['status'] } = {},
): Promise<Attempt[]> {
  const db = await openAppDb();
  let list = f.lessonId !== undefined
    ? await db.getAllFromIndex('attempts', 'lessonId', f.lessonId)
    : await db.getAll('attempts');
  if (f.since !== undefined) list = list.filter((a) => a.createdAt >= f.since!);
  if (f.status !== undefined) list = list.filter((a) => a.status === f.status);
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deleteAttempt(id: string): Promise<void> {
  const db = await openAppDb();
  const tx = db.transaction(['attempts', 'recordings', 'pendingAudio'], 'readwrite');
  const a = await tx.objectStore('attempts').get(id);
  if (a?.recordingId) await tx.objectStore('recordings').delete(a.recordingId);
  await tx.objectStore('pendingAudio').delete(id);
  await tx.objectStore('attempts').delete(id);
  await tx.done;
  await touchData();
}

// ---- Bản ghi giọng bé ----
export async function getRecording(id: string): Promise<Blob | undefined> {
  return (await openAppDb()).get('recordings', id);
}
export async function deleteRecordings(ids: string[]): Promise<void> {
  const db = await openAppDb();
  const tx = db.transaction(['recordings', 'attempts'], 'readwrite');
  const wanted = new Set(ids);
  for (const id of ids) await tx.objectStore('recordings').delete(id);
  for (const a of await tx.objectStore('attempts').getAll()) {
    if (a.recordingId && wanted.has(a.recordingId)) await tx.objectStore('attempts').put({ ...a, recordingId: null });
  }
  await tx.done;
}
export async function deleteRecordingsOlderThan(ms: number, now: number = Date.now()): Promise<number> {
  const old = (await listAttempts()).filter((a) => a.recordingId && a.createdAt < now - ms);
  await deleteRecordings(old.map((a) => a.recordingId!));
  return old.length;
}

// ---- Âm thanh chờ chấm ----
export async function getPendingWav(attemptId: string): Promise<Blob | undefined> {
  return (await openAppDb()).get('pendingAudio', attemptId);
}
export async function deletePendingWav(attemptId: string): Promise<void> {
  await (await openAppDb()).delete('pendingAudio', attemptId);
}

// ---- Cài đặt ----
export async function getSettings(): Promise<AppSettings> {
  const s = await (await openAppDb()).get('settings', SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...s };
}
export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const next = { ...(await getSettings()), ...patch };
  await (await openAppDb()).put('settings', next, SETTINGS_KEY);
  return next;
}
