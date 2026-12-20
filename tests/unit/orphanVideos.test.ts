import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { cleanupOrphanVideos, markImporting, unmarkImporting } from '../../src/lesson/orphanVideos';
import { closeAppDb, listVideoIds, saveLesson, saveVideo } from '../../src/db/db';
import { DEFAULT_COVER } from '../../src/lesson/cover';
import type { Lesson } from '../../src/db/schema';

const lesson = (id: string, videoId: string | null): Lesson => ({ id, title: id, status: 'ready', createdAt: 1, updatedAt: 1, videoId,
  videoFileName: 'v.mp4', rangeStartSec: 0, rangeEndSec: 10, coverImage: null, speakerNames: {}, locale: 'en-US', subtitleCover: DEFAULT_COVER });
const video = (id: string) => saveVideo({ id, blob: new Blob(['x']), fileName: 'v.mp4', mimeType: 'video/mp4' });

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
});

describe('dọn video mồ côi', () => {
  it('xoá video không bài nào dùng; giữ video của bài và video đang được thêm', async () => {
    await video('used'); await video('orphan'); await video('busy');
    await saveLesson(lesson('L', 'used'));
    markImporting('busy');
    expect(await cleanupOrphanVideos()).toBe(1);
    expect((await listVideoIds()).sort()).toEqual(['busy', 'used']);
    unmarkImporting('busy');
    expect(await cleanupOrphanVideos()).toBe(1);
    expect(await listVideoIds()).toEqual(['used']);
  });
  it('dấu "đang thêm" quá cũ (tab đã đóng) thì không còn giữ', async () => {
    await video('stale');
    localStorage.setItem('importing:stale', String(Date.now() - 7 * 3600_000));
    expect(await cleanupOrphanVideos()).toBe(1);
  });
});
