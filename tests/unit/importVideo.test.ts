import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { importVideo, validateImport, type ImportStage } from '../../src/lesson/importVideo';
import { closeAppDb, getLesson, listLessons, listSentences, listVideoIds, saveVideo } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';
import type { RawPhrase } from '../../src/azure/speechService';

const fakeDecode = async (_f: Blob, s: number, e: number) => ({ samples: new Float32Array(Math.round((e - s) * 16000)), sampleRate: 16000 as const });
const noCover = async () => null;
const file = () => new File([new Uint8Array(100)], 'At the zoo.mp4', { type: 'video/mp4' });
const phrases: RawPhrase[] = [
  { speaker: 1, startMs: 0, endMs: 1000, text: 'Hello.', words: [{ text: 'Hello', startMs: 0, endMs: 900 }] },
  { speaker: 2, startMs: 1500, endMs: 2500, text: 'Hi.', words: [{ text: 'Hi', startMs: 1500, endMs: 2400 }] },
];

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  delete window.__speechServiceOverride;
});

async function dbIsEmpty() {
  expect(await listLessons()).toEqual([]);
  expect(await listVideoIds()).toEqual([]);
}

describe('validateImport', () => {
  const ok = { size: 1000, type: 'video/mp4' };
  it('hợp lệ → null', () => expect(validateImport(ok, 0, 60, 120)).toBeNull());
  it('video gốc dài quá 60 phút → khuyên cắt ngắn (máy có thể không đủ bộ nhớ)', () =>
    expect(validateImport(ok, 0, 60, 61 * 60)).toMatch(/60 phút/));
  it('file quá 1 GB', () => expect(validateImport({ size: 1_000_000_001, type: 'video/mp4' }, 0, 10, 20)).toMatch(/1 GB/));
  it('không phải video', () => expect(validateImport({ size: 10, type: 'image/png' }, 0, 10, 20)).toMatch(/không phải video/));
  it('đoạn dài quá 15 phút', () => expect(validateImport(ok, 0, 901, 2000)).toMatch(/15 phút/));
  it('điểm cuối không sau điểm đầu', () => expect(validateImport(ok, 10, 10, 20)).toMatch(/sau/));
  it('điểm cuối vượt độ dài video', () => expect(validateImport(ok, 0, 25, 20)).toMatch(/dài/));
});

describe('importVideo', () => {
  it('tạo bài nháp với các câu, thời gian cộng điểm đầu đoạn', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const stages: ImportStage[] = [];
    const id = await importVideo(file(), 30, 40, (s) => stages.push(s), new AbortController().signal, { decode: fakeDecode, captureCover: noCover });
    const lesson = await getLesson(id);
    expect(lesson?.status).toBe('draft');
    expect(lesson?.title).toBe('At the zoo');
    expect(lesson?.rangeStartSec).toBe(30);
    const sentences = await listSentences(id);
    expect(sentences.map((s) => [s.text, s.speaker])).toEqual([['Hello.', 'A'], ['Hi.', 'B']]);
    expect(sentences[0].startSec).toBe(30);
    expect(stages).toEqual(['saving', 'extracting', 'transcribing', 'done']);
  });

  it('không có câu nào → lỗi và DB sạch', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases: [] });
    await expect(importVideo(file(), 0, 10, () => {}, new AbortController().signal, { decode: fakeDecode, captureCover: noCover }))
      .rejects.toThrow('Không nghe ra lời tiếng Anh nào trong đoạn này');
    await dbIsEmpty();
  });

  it('hết chỗ lưu → câu hướng dẫn và DB sạch', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const fullDisk = async () => { throw new DOMException('full', 'QuotaExceededError'); };
    await expect(importVideo(file(), 0, 10, () => {}, new AbortController().signal, { decode: fakeDecode, captureCover: noCover, saveVideo: fullDisk }))
      .rejects.toThrow('Trình duyệt hết chỗ lưu');
    await dbIsEmpty();
  });

  it('huỷ khi máy đang nghe video → dừng ngay bộ nghe, báo đã huỷ, DB sạch', async () => {
    let cancelled = false;
    let rejectT: (e: unknown) => void = () => {};
    window.__speechServiceOverride = {
      ...createMockSpeech(),
      transcribe: () => new Promise((_, rej) => { rejectT = rej; }),
      cancel: () => { cancelled = true; rejectT(new DOMException('huỷ', 'AbortError')); },
    };
    const ctrl = new AbortController();
    const p = importVideo(file(), 0, 10, (s) => { if (s === 'transcribing') setTimeout(() => ctrl.abort(), 10); }, ctrl.signal,
      { decode: fakeDecode, captureCover: noCover, saveVideo });
    await expect(p).rejects.toThrow('Đã huỷ');
    expect(cancelled).toBe(true);
    await dbIsEmpty();
  });

  it('huỷ giữa chừng → DB sạch', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases, delayMs: 50 });
    const ctrl = new AbortController();
    const p = importVideo(file(), 0, 10, (s) => { if (s === 'transcribing') ctrl.abort(); }, ctrl.signal,
      { decode: fakeDecode, captureCover: noCover, saveVideo });
    await expect(p).rejects.toThrow('Đã huỷ');
    await dbIsEmpty();
  });

  it('Azure báo khoá sai → câu của Azure, DB sạch', async () => {
    window.__speechServiceOverride = createMockSpeech({ transcribeError: 'bad-key' });
    await expect(importVideo(file(), 0, 10, () => {}, new AbortController().signal, { decode: fakeDecode, captureCover: noCover }))
      .rejects.toThrow('Khoá Azure không đúng');
    await dbIsEmpty();
  });

  it('không đọc được tiếng trong video → câu hướng dẫn, DB sạch', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const broken = async () => { throw new DOMException('bad', 'EncodingError'); };
    await expect(importVideo(file(), 0, 10, () => {}, new AbortController().signal, { decode: broken, captureCover: noCover }))
      .rejects.toThrow('Không đọc được tiếng trong video');
    await dbIsEmpty();
  });
});
