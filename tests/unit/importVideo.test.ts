import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { importSegments, importVideo, validateImport, validateSource, type ImportStage } from '../../src/lesson/importVideo';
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

describe('validateSource (cả file, trước khi cắt)', () => {
  it('hợp lệ → null; quá 60 phút, quá 1 GB, không phải video → báo', () => {
    expect(validateSource({ size: 1000, type: 'video/mp4' }, 3000)).toBeNull();
    expect(validateSource({ size: 1000, type: 'video/mp4' }, 61 * 60)).toMatch(/60 phút/);
    expect(validateSource({ size: 1_000_000_001, type: 'video/mp4' }, 10)).toMatch(/1 GB/);
    expect(validateSource({ size: 10, type: 'image/png' }, 10)).toMatch(/không phải video/);
  });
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

describe('importSegments: nhiều bài từ một video', () => {
  const deps = { decode: fakeDecode, captureCover: noCover };
  const jobs = [
    { start: 0, end: 10, title: 'Pets' },
    { start: 10, end: 20, title: 'School' },
    { start: 20, end: 30, title: 'Food' },
  ];

  it('mỗi đoạn một bài nháp đúng tên và khoảng, video lưu một lần', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const seen: [number, ImportStage][] = [];
    const r = await importSegments(file(), jobs.slice(0, 2), (i, st) => seen.push([i, st]), new AbortController().signal, deps);
    expect(r.map((x) => [x.title, !!x.lessonId, x.error])).toEqual([['Pets', true, null], ['School', true, null]]);
    const lessons = (await listLessons()).sort((a, b) => a.rangeStartSec - b.rangeStartSec);
    expect(lessons.map((l) => [l.title, l.rangeStartSec, l.rangeEndSec, l.status])).toEqual([['Pets', 0, 10, 'draft'], ['School', 10, 20, 'draft']]);
    expect(await listVideoIds()).toHaveLength(1);
    expect(seen).toContainEqual([1, 'transcribing']);
  });

  it('một đoạn không có lời → báo lỗi đoạn đó, các đoạn khác vẫn tạo', async () => {
    const base = createMockSpeech({ phrases });
    let n = 0;
    window.__speechServiceOverride = { ...base, transcribe: async (w, l) => (++n === 2 ? [] : base.transcribe(w, l)) };
    const r = await importSegments(file(), jobs, () => {}, new AbortController().signal, deps);
    expect(r.map((x) => !!x.lessonId)).toEqual([true, false, true]);
    expect(r[1].error).toMatch(/Không nghe ra lời/);
    expect((await listLessons()).map((l) => l.title).sort()).toEqual(['Food', 'Pets']);
  });

  it('huỷ sau bài đầu → báo đã huỷ kèm bài đã xong; giữ bài đó và video', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const ctrl = new AbortController();
    const err = await importSegments(file(), jobs, (i, st) => { if (i === 0 && st === 'done') ctrl.abort(); }, ctrl.signal, deps)
      .then(() => null, (e) => e);
    expect(err?.message).toBe('Đã huỷ.');
    const lessons = await listLessons();
    expect(lessons.map((l) => l.title)).toEqual(['Pets']);
    expect(err.partial).toEqual([{ title: 'Pets', lessonId: lessons[0].id, error: null }]);
    expect(await listVideoIds()).toHaveLength(1);
  });

  it('đọc tiếng cả file một lần cho mọi đoạn, mỗi bài lấy đúng phần của mình', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    let calls = 0;
    const decodeAll = async () => { calls++; return new Float32Array(40 * 16000); };
    const r = await importSegments(file(), jobs, () => {}, new AbortController().signal, { captureCover: noCover, decodeAll });
    expect(calls).toBe(1);
    expect(r.every((x) => x.lessonId)).toBe(true);
  });

  it('đọc tiếng lỗi → mọi đoạn báo lỗi đọc tiếng, không treo', async () => {
    window.__speechServiceOverride = createMockSpeech({ phrases });
    const decodeAll = async () => { throw new DOMException('bad', 'EncodingError'); };
    const r = await importSegments(file(), jobs.slice(0, 2), () => {}, new AbortController().signal, { captureCover: noCover, decodeAll });
    expect(r.map((x) => x.error)).toEqual([expect.stringMatching(/Không đọc được tiếng/), expect.stringMatching(/Không đọc được tiếng/)]);
    await dbIsEmpty();
  });
});
