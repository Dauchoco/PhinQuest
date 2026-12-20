import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import type { AppSettings, Attempt, Lesson, Sentence } from './schema';
import { DB_VERSION, DEFAULT_SETTINGS, getSettings, openAppDb, saveSettings } from './db';
import { APP_VERSION } from '../version';

export { backupDue } from './backupDue';

export type BackupKind = 'full' | 'compact';
const FORMAT = 1;

interface Manifest { format: number; kind: BackupKind; createdAt: number; appVersion: string; dbVersion: number }
type LessonOut = Omit<Lesson, 'coverImage'> & { coverImage: { file: string; type: string } | null };
interface VideoOut { id: string; fileName: string; mimeType: string; size?: number; lastModified?: number; file: string }
interface DataJson {
  lessons: LessonOut[]; sentences: Sentence[]; attempts: Attempt[]; videos: VideoOut[];
  recordings: { id: string; type: string; file: string }[]; pending: { id: string; type: string; file: string }[];
  /** Chỉ cách tính điểm. Không bao giờ có khoá hay vùng Azure. */
  settings: { formula: AppSettings['formula'] };
}

export class BackupError extends Error {}
const NOT_BACKUP = 'File này không phải bản sao lưu của ứng dụng Luyện nói. Hãy chọn file .zip đã tải về từ trang Sao lưu.';

async function bytes(b: Blob): Promise<Uint8Array> {
  if (typeof b.arrayBuffer === 'function') return new Uint8Array(await b.arrayBuffer());
  // Blob cũ không có arrayBuffer() (ví dụ jsdom trong test)
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(b);
  });
}

const pad = (n: number) => String(n).padStart(2, '0');
function stamp(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export async function exportBackup(kind: BackupKind): Promise<{ blob: Blob; fileName: string }> {
  const db = await openAppDb();
  const now = Date.now();
  const files: Zippable = {};
  const put = (name: string, data: Uint8Array) => { files[name] = [data, { level: 0 }]; };

  const lessons: LessonOut[] = [];
  for (const l of await db.getAll('lessons')) {
    let cover: LessonOut['coverImage'] = null;
    if (l.coverImage) {
      cover = { file: `covers/${l.id}`, type: l.coverImage.type };
      put(cover.file, await bytes(l.coverImage));
    }
    lessons.push({ ...l, coverImage: cover, ...(kind === 'compact' ? { videoId: null } : {}) });
  }

  const videos: VideoOut[] = [];
  const recordings: DataJson['recordings'] = [];
  let attempts = await db.getAll('attempts');
  if (kind === 'full') {
    for (const v of await db.getAll('videos')) {
      const file = `videos/${v.id}`;
      put(file, await bytes(v.blob));
      videos.push({ id: v.id, fileName: v.fileName, mimeType: v.mimeType, size: v.size, lastModified: v.lastModified, file });
    }
    for (const id of await db.getAllKeys('recordings')) {
      const b = await db.get('recordings', id);
      if (!b) continue;
      const file = `recordings/${id}`;
      put(file, await bytes(b));
      recordings.push({ id, type: b.type, file });
    }
  } else {
    attempts = attempts.map((a) => ({ ...a, recordingId: null }));
  }

  // Âm thanh chờ chấm luôn đi kèm (nhỏ), để chấm lại được sau khi khôi phục.
  const pending: DataJson['pending'] = [];
  for (const id of await db.getAllKeys('pendingAudio')) {
    const b = await db.get('pendingAudio', id);
    if (!b) continue;
    const file = `pending/${id}`;
    put(file, await bytes(b));
    pending.push({ id, type: b.type, file });
  }

  const settings = await getSettings();
  const data: DataJson = {
    lessons, sentences: await db.getAll('sentences'), attempts, videos, recordings, pending,
    settings: { formula: settings.formula },
  };
  const manifest: Manifest = { format: FORMAT, kind, createdAt: now, appVersion: APP_VERSION, dbVersion: DB_VERSION };
  files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  files['data.json'] = strToU8(JSON.stringify(data));

  const zipped = zipSync(files, { level: 6 });
  await saveSettings({ lastBackupAt: now });
  return {
    blob: new Blob([zipped as Uint8Array<ArrayBuffer>], { type: 'application/zip' }),
    fileName: `luyen-noi-sao-luu-${kind === 'full' ? 'day-du' : 'gon'}-${stamp(now)}.zip`,
  };
}

function readZip(raw: Uint8Array): { manifest: Manifest; data: DataJson; files: Record<string, Uint8Array> } {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(raw); } catch { throw new BackupError(NOT_BACKUP); }
  let manifest: Manifest;
  let data: DataJson;
  try {
    manifest = JSON.parse(strFromU8(files['manifest.json']));
    data = JSON.parse(strFromU8(files['data.json']));
  } catch { throw new BackupError(NOT_BACKUP); }
  if (typeof manifest?.format !== 'number' || !Array.isArray(data?.lessons) || !Array.isArray(data?.attempts)) throw new BackupError(NOT_BACKUP);
  if (manifest.format > FORMAT) {
    throw new BackupError('Bản sao lưu này được tạo bởi phiên bản mới hơn của ứng dụng. Hãy tải lại trang (Ctrl+F5) để lấy bản mới nhất rồi thử lại.');
  }
  return { manifest, data, files };
}

/**
 * Khôi phục. 'replace': xoá hết dữ liệu học rồi nạp file (giữ khoá Azure của máy này).
 * 'merge': chỉ thêm những gì chưa có (theo id), nên gộp lại cùng một file không nhân đôi.
 */
export async function importBackup(file: Blob, mode: 'replace' | 'merge'): Promise<{ lessons: number; attempts: number; missingVideos: number }> {
  const { data, files } = readZip(await bytes(file));
  const blobOf = (name: string, type: string) => {
    const b = files[name];
    return b ? new Blob([b as Uint8Array<ArrayBuffer>], { type }) : null;
  };
  // Dựng sẵn mọi thứ trước khi mở giao dịch: lỗi ở đây không làm đổi dữ liệu.
  const videoIds = new Set(data.videos.filter((v) => files[v.file]).map((v) => v.id));
  const lessons: Lesson[] = data.lessons.map((l) => ({
    ...l,
    coverImage: l.coverImage ? blobOf(l.coverImage.file, l.coverImage.type) : null,
    videoId: l.videoId && videoIds.has(l.videoId) ? l.videoId : null,
  }));
  const recordingIds = new Set(data.recordings.filter((r) => files[r.file]).map((r) => r.id));
  const attempts: Attempt[] = data.attempts.map((a) => ({ ...a, recordingId: a.recordingId && recordingIds.has(a.recordingId) ? a.recordingId : null }));

  const db = await openAppDb();
  const stores = ['lessons', 'videos', 'sentences', 'attempts', 'recordings', 'pendingAudio', 'settings'] as const;
  const tx = db.transaction(stores, 'readwrite');
  if (mode === 'replace') {
    for (const s of stores) if (s !== 'settings') await tx.objectStore(s).clear();
  }
  const has = async (store: (typeof stores)[number], key: string) => mode === 'merge' && (await tx.objectStore(store).getKey(key)) !== undefined;

  let addedLessons = 0;
  let missingVideos = 0;
  for (const l of lessons) {
    if (await has('lessons', l.id)) continue;
    await tx.objectStore('lessons').put(l);
    addedLessons++;
    if (!l.videoId) missingVideos++;
  }
  for (const v of data.videos) {
    if (!videoIds.has(v.id) || await has('videos', v.id)) continue;
    await tx.objectStore('videos').put({ id: v.id, fileName: v.fileName, mimeType: v.mimeType, size: v.size, lastModified: v.lastModified, blob: blobOf(v.file, v.mimeType)! });
  }
  for (const s of data.sentences) {
    if (await has('sentences', s.id)) continue;
    await tx.objectStore('sentences').put(s);
  }
  let addedAttempts = 0;
  for (const a of attempts) {
    if (await has('attempts', a.id)) continue;
    await tx.objectStore('attempts').put(a);
    addedAttempts++;
  }
  for (const r of data.recordings) {
    if (!recordingIds.has(r.id) || await has('recordings', r.id)) continue;
    await tx.objectStore('recordings').put(blobOf(r.file, r.type)!, r.id);
  }
  for (const p of data.pending ?? []) {
    const b = blobOf(p.file, p.type);
    if (!b || await has('pendingAudio', p.id)) continue;
    await tx.objectStore('pendingAudio').put(b, p.id);
  }
  const current: AppSettings = { ...DEFAULT_SETTINGS, ...(await tx.objectStore('settings').get('app')) };
  const next: AppSettings = {
    ...current,
    ...(mode === 'replace' && data.settings?.formula ? { formula: data.settings.formula } : {}),
    lastDataChangeAt: Date.now(),
  };
  await tx.objectStore('settings').put(next, 'app');
  await tx.done;
  return { lessons: addedLessons, attempts: addedAttempts, missingVideos };
}
