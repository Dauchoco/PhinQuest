import { beforeEach, describe, expect, it } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
import { IDBFactory } from 'fake-indexeddb';
import { unzipSync, strFromU8 } from 'fflate';
import {
  addAttempt, closeAppDb, getLesson, getPendingWav, getRecording, getSettings, getVideo, listAttempts, listLessons,
  findSameVideo, listSentences, listVideoIds, replaceSentences, saveLesson, saveSettings, saveVideo,
} from '../../src/db/db';
import { backupDue, exportBackup, importBackup } from '../../src/db/backup';
import { visibleLessons } from '../../src/lesson/rolePlay';
import { DEFAULT_SETTINGS } from '../../src/db/db';
import { PRESETS } from '../../src/scoring/formula';
import type { Attempt, Lesson } from '../../src/db/schema';

const KEY = 'SECRET-azure-key-1234567890';
const DAY = 86_400_000;

const lesson = (id: string): Lesson => ({ id, title: 'Bài ' + id, status: 'ready', createdAt: 1, updatedAt: 2,
  videoId: 'v-' + id, videoFileName: id + '.mp4', rangeStartSec: 0, rangeEndSec: 20, coverImage: new Blob(['jpg-' + id], { type: 'image/jpeg' }),
  speakerNames: { A: 'Tom', B: 'Lily' }, locale: 'en-US', subtitleCover: { enabled: true, x: 0, y: 0.8, w: 1, h: 0.18 } });
const attempt = (id: string, lessonId: string, status: Attempt['status'] = 'scored'): Attempt => ({ id, lessonId, sentenceId: lessonId + '-s0',
  sentenceText: 'Hello', locale: 'en-US', mode: 'practice', createdAt: 100, durationSec: 2, recordingId: 'r-' + id, status,
  components: status === 'scored' ? { accuracy: 80, completeness: 90, fluency: 70, prosody: null } : null, words: [], raw: { x: 1 } });

async function freshDb() {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
}

// Blob của jsdom không qua được structuredClone của fake-indexeddb (thành object rỗng); trình duyệt thật thì được.
// Dùng Blob của Node cho file test này để kiểm tra đúng nội dung.
globalThis.Blob = NodeBlob as unknown as typeof Blob;

async function blobText(b: Blob | undefined | null): Promise<string | null> {
  return b ? b.text() : null;
}
async function blobBytes(b: Blob): Promise<Uint8Array> {
  return new Uint8Array(await b.arrayBuffer());
}

async function seed() {
  await saveSettings({ azureKey: KEY, azureRegion: 'southeastasia', setupDone: true, formula: PRESETS.advanced });
  for (const id of ['L1', 'L2']) {
    await saveLesson(lesson(id));
    await saveVideo({ id: 'v-' + id, blob: new Blob(['video-' + id], { type: 'video/mp4' }), fileName: id + '.mp4', mimeType: 'video/mp4', size: 7, lastModified: 42 });
    await replaceSentences(id, [{ id: id + '-s0', lessonId: id, order: 0, speaker: 'A', startSec: 0, endSec: 1, text: 'Hello',
      words: [{ text: 'Hello', startSec: 0, endSec: 1 }] }]);
  }
  await addAttempt(attempt('a1', 'L1'), new Blob(['rec-a1'], { type: 'audio/webm' }), null);
  await addAttempt(attempt('a2', 'L1', 'pending'), new Blob(['rec-a2'], { type: 'audio/webm' }), new Blob(['wav-a2'], { type: 'audio/wav' }));
}

async function snapshot() {
  const lessons = await listLessons();
  const out: Record<string, unknown> = {};
  for (const l of lessons.sort((a, b) => a.id.localeCompare(b.id))) {
    out[l.id] = { ...l, coverImage: await blobText(l.coverImage), video: await blobText((await getVideo(l.videoId!))?.blob),
      sentences: await listSentences(l.id) };
  }
  const attempts = await listAttempts();
  out.attempts = attempts;
  const recordings: (string | null)[] = [];
  for (const a of attempts) recordings.push(a.recordingId ? await blobText(await getRecording(a.recordingId)) : null);
  out.recordings = recordings;
  return out;
}

beforeEach(freshDb);

describe('sao lưu', () => {
  it('đầy đủ: xuất → xoá → khôi phục thay thế thì mọi thứ giống hệt; khoá Azure không nằm trong file', async () => {
    await seed();
    const recBefore = await blobText(await getRecording('r-a1'));
    const before = JSON.stringify({ l: await snapshot() });
    const { blob, fileName } = await exportBackup('full');
    expect(fileName).toMatch(/^luyen-noi-sao-luu-day-du-\d{4}-\d{2}-\d{2}-\d{4}\.zip$/);
    expect((await getSettings()).lastBackupAt).not.toBeNull();

    const files = unzipSync(await blobBytes(blob));
    expect(JSON.parse(strFromU8(files['manifest.json']))).toMatchObject({ format: 1, kind: 'full', dbVersion: 1 });
    for (const [name, bytes] of Object.entries(files)) {
      expect(strFromU8(bytes).includes(KEY), name).toBe(false);
      expect(strFromU8(bytes).includes('southeastasia'), name).toBe(false);
    }

    await freshDb();
    const r = await importBackup(blob, 'replace');
    expect(r).toEqual({ lessons: 2, attempts: 2, missingVideos: 0 });
    expect(JSON.stringify({ l: await snapshot() })).toBe(before);
    expect(await blobText(await getRecording('r-a1'))).toBe(recBefore);
    expect(await blobText(await getPendingWav('a2'))).toBe('wav-a2');
    expect((await getSettings()).formula).toEqual(PRESETS.advanced);
    expect((await getSettings()).azureKey).toBe('');
    expect(await findSameVideo({ fileName: 'L1.mp4', size: 7, lastModified: 42 })).toBe('v-L1');
  });

  it('thay thế giữ khoá Azure của máy đang dùng và xoá dữ liệu cũ', async () => {
    await seed();
    const { blob } = await exportBackup('full');
    await freshDb();
    await saveSettings({ azureKey: 'other', azureRegion: 'eastus', setupDone: true });
    await saveLesson(lesson('OLD'));
    await importBackup(blob, 'replace');
    expect(await getLesson('OLD')).toBeUndefined();
    const s = await getSettings();
    expect([s.azureKey, s.azureRegion, s.setupDone]).toEqual(['other', 'eastus', true]);
  });

  it('gọn: không kèm video, bản ghi; khôi phục thì bài thiếu video bị ẩn với bé', async () => {
    await seed();
    const { blob, fileName } = await exportBackup('compact');
    expect(fileName).toContain('-gon-');
    const names = Object.keys(unzipSync(await blobBytes(blob)));
    expect(names.some((n) => n.startsWith('videos/') || n.startsWith('recordings/'))).toBe(false);
    await freshDb();
    const r = await importBackup(blob, 'replace');
    expect(r).toEqual({ lessons: 2, attempts: 2, missingVideos: 2 });
    expect((await getLesson('L1'))?.videoId).toBeNull();
    expect(visibleLessons(await listLessons(), new Set(await listVideoIds()))).toEqual([]);
    expect((await listAttempts()).every((a) => a.recordingId === null)).toBe(true);
  });

  it('gộp cùng một file hai lần không nhân đôi kết quả', async () => {
    await seed();
    const { blob } = await exportBackup('full');
    await freshDb();
    await saveLesson(lesson('MINE'));
    expect((await importBackup(blob, 'merge')).attempts).toBe(2);
    expect((await importBackup(blob, 'merge'))).toEqual({ lessons: 0, attempts: 0, missingVideos: 0 });
    expect(await listAttempts()).toHaveLength(2);
    expect((await listLessons()).map((l) => l.id).sort()).toEqual(['L1', 'L2', 'MINE']);
  });

  it('file không phải bản sao lưu → báo lỗi tiếng Việt, không đổi dữ liệu', async () => {
    await seed();
    await expect(importBackup(new Blob(['hello']), 'replace')).rejects.toThrow('File này không phải bản sao lưu của ứng dụng');
    expect(await listLessons()).toHaveLength(2);
  });
});

describe('backupDue', () => {
  const now = 100 * DAY;
  it('chưa sao lưu bao giờ, có dữ liệu, 8 ngày → nhắc', () => {
    expect(backupDue({ ...DEFAULT_SETTINGS, lastBackupAt: null, lastDataChangeAt: now - 8 * DAY }, now)).toBe(true);
  });
  it('vừa sao lưu → không nhắc', () => {
    expect(backupDue({ ...DEFAULT_SETTINGS, lastBackupAt: now - DAY, lastDataChangeAt: now }, now)).toBe(false);
  });
  it('không có thay đổi mới → không nhắc', () => {
    expect(backupDue({ ...DEFAULT_SETTINGS, lastBackupAt: now - 30 * DAY, lastDataChangeAt: now - 31 * DAY }, now)).toBe(false);
  });
});
