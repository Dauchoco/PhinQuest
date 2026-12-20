import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { importVideo, replaceLessonVideo } from '../../src/lesson/importVideo';
import { closeAppDb, deleteLesson, getLesson, listVideoIds, saveVideo } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';
import type { RawPhrase } from '../../src/azure/speechService';

const fakeDecode = async (_f: Blob, s: number, e: number) => ({ samples: new Float32Array(Math.round((e - s) * 16000)), sampleRate: 16000 as const });
const noCover = async () => null;
const file = (name = 'Zoo.mp4', size = 100, lastModified = 1000) => new File([new Uint8Array(size)], name, { type: 'video/mp4', lastModified });
const phrases: RawPhrase[] = [{ speaker: 1, startMs: 0, endMs: 1000, text: 'Hello.', words: [{ text: 'Hello', startMs: 0, endMs: 900 }] }];
const imp = (f: File, s = 0, e = 10) => importVideo(f, s, e, () => {}, new AbortController().signal, { decode: fakeDecode, captureCover: noCover });

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  window.__speechServiceOverride = createMockSpeech({ phrases });
});

describe('nhiều bài từ cùng một video', () => {
  it('chỉ lưu một bản video; xoá một bài thì video vẫn còn cho bài kia', async () => {
    const a = await imp(file(), 0, 10);
    const b = await imp(file(), 20, 30);
    expect(await listVideoIds()).toHaveLength(1);
    expect((await getLesson(a))!.videoId).toBe((await getLesson(b))!.videoId);
    await deleteLesson(a);
    expect(await listVideoIds()).toHaveLength(1);
    await deleteLesson(b);
    expect(await listVideoIds()).toHaveLength(0);
  });
  it('file khác (khác cỡ hoặc ngày sửa) thì lưu riêng', async () => {
    await imp(file('Zoo.mp4', 100, 1000));
    await imp(file('Zoo.mp4', 101, 1000));
    await imp(file('Zoo.mp4', 100, 2000));
    expect(await listVideoIds()).toHaveLength(3);
  });
  it('tách lời lỗi thì không xoá video bài khác đang dùng', async () => {
    const a = await imp(file());
    window.__speechServiceOverride = createMockSpeech({ transcribeError: 'network' });
    await expect(imp(file(), 20, 30)).rejects.toThrow();
    expect(await listVideoIds()).toEqual([(await getLesson(a))!.videoId]);
  });
});

describe('chọn lại file video trong trang sửa bài', () => {
  it('không phải video → báo lỗi tiếng Việt, bài giữ nguyên', async () => {
    const id = await imp(file());
    const lesson = (await getLesson(id))!;
    await expect(replaceLessonVideo(lesson, new File(['x'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow(/không phải video/);
    expect((await getLesson(id))!.videoId).toBe(lesson.videoId);
  });
  it('hết chỗ lưu → báo lỗi tiếng Việt', async () => {
    const id = await imp(file());
    const full = async () => { throw new DOMException('full', 'QuotaExceededError'); };
    await expect(replaceLessonVideo((await getLesson(id))!, file('New.mp4', 50), full)).rejects.toThrow(/hết chỗ lưu/);
  });
  it('thay video → xoá bản cũ nếu không bài nào khác dùng', async () => {
    const id = await imp(file());
    const old = (await getLesson(id))!.videoId!;
    const next = await replaceLessonVideo((await getLesson(id))!, file('New.mp4', 50));
    expect(next.videoId).not.toBe(old);
    expect(await listVideoIds()).toEqual([next.videoId]);
    expect((await getLesson(id))!.videoFileName).toBe('New.mp4');
  });
  it('bài khôi phục bản gọn (chưa có video) chọn lại đúng file đang có sẵn → dùng chung, không lưu thêm', async () => {
    await saveVideo({ id: 'V0', blob: file(), fileName: 'Zoo.mp4', mimeType: 'video/mp4', size: 100, lastModified: 1000 });
    const id = await imp(file('Other.mp4', 10));
    const next = await replaceLessonVideo({ ...(await getLesson(id))!, videoId: null }, file());
    expect(next.videoId).toBe('V0');
  });
});
