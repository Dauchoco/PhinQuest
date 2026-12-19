import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import {
  addAttempt, closeAppDb, deleteLesson, deleteRecordingsOlderThan, getLesson, getRecording,
  getSettings, getVideo, listAttempts, listSentences, saveLesson, saveVideo, replaceSentences,
  DEFAULT_SETTINGS,
} from '../../src/db/db';
import type { Attempt, Lesson, Sentence } from '../../src/db/schema';

export function makeLesson(id: string, over: Partial<Lesson> = {}): Lesson {
  return {
    id, title: 'Bài ' + id, status: 'ready', createdAt: 1, updatedAt: 1,
    videoId: 'v-' + id, videoFileName: id + '.mp4', rangeStartSec: 0, rangeEndSec: 20,
    coverImage: null, speakerNames: { A: 'A', B: 'B' }, locale: 'en-US',
    subtitleCover: { enabled: false, x: 0, y: 0.8, w: 1, h: 0.18 }, ...over,
  };
}

function makeSentence(lessonId: string, order: number): Sentence {
  return { id: `${lessonId}-s${order}`, lessonId, order, speaker: order % 2 ? 'B' : 'A',
    startSec: order, endSec: order + 1, text: 'Hello ' + order, words: null };
}

function makeAttempt(id: string, lessonId: string, createdAt: number, recordingId: string | null): Attempt {
  return { id, lessonId, sentenceId: lessonId + '-s0', sentenceText: 'Hello 0', locale: 'en-US',
    mode: 'practice', createdAt, durationSec: 2, recordingId, status: 'scored',
    components: { accuracy: 80, completeness: 90, fluency: 70, prosody: 60 }, words: [], raw: null };
}

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
});

describe('lớp dữ liệu', () => {
  it('lưu và đọc lại bài', async () => {
    await saveLesson(makeLesson('L1'));
    expect((await getLesson('L1'))?.title).toBe('Bài L1');
  });

  it('listSentences trả theo thứ tự order', async () => {
    await replaceSentences('L1', [makeSentence('L1', 2), makeSentence('L1', 0), makeSentence('L1', 1)]);
    expect((await listSentences('L1')).map((s) => s.order)).toEqual([0, 1, 2]);
  });

  it('replaceSentences thay hết câu cũ của bài', async () => {
    await replaceSentences('L1', [makeSentence('L1', 0), makeSentence('L1', 1)]);
    await replaceSentences('L1', [makeSentence('L1', 5)]);
    expect((await listSentences('L1')).map((s) => s.order)).toEqual([5]);
  });

  it('deleteLesson xoá video, câu, lượt thử, bản ghi của bài đó và giữ bài khác', async () => {
    for (const id of ['L1', 'L2']) {
      await saveLesson(makeLesson(id));
      await saveVideo({ id: 'v-' + id, blob: new Blob(['x']), fileName: id, mimeType: 'video/mp4' });
      await replaceSentences(id, [makeSentence(id, 0)]);
      await addAttempt(makeAttempt('a-' + id, id, 1, 'r-a-' + id), new Blob(['rec']), null);
    }
    await deleteLesson('L1');
    expect(await getLesson('L1')).toBeUndefined();
    expect(await getVideo('v-L1')).toBeUndefined();
    expect(await listSentences('L1')).toEqual([]);
    expect(await listAttempts({ lessonId: 'L1' })).toEqual([]);
    expect(await getRecording('r-a-L1')).toBeUndefined();
    expect(await getLesson('L2')).toBeDefined();
    expect(await getVideo('v-L2')).toBeDefined();
    expect(await listAttempts({ lessonId: 'L2' })).toHaveLength(1);
    expect(await getRecording('r-a-L2')).toBeDefined();
  });

  it('deleteRecordingsOlderThan xoá bản ghi cũ, giữ điểm', async () => {
    const day = 864e5;
    const now = 100 * day;
    await addAttempt(makeAttempt('old', 'L1', now - 10 * day, 'r-old'), new Blob(['o']), null);
    await addAttempt(makeAttempt('new', 'L1', now - 1 * day, 'r-new'), new Blob(['n']), null);
    expect(await deleteRecordingsOlderThan(7 * day, now)).toBe(1);
    expect(await getRecording('r-old')).toBeUndefined();
    expect(await getRecording('r-new')).toBeDefined();
    const old = (await listAttempts()).find((a) => a.id === 'old')!;
    expect(old.recordingId).toBeNull();
    expect(old.components?.accuracy).toBe(80);
  });

  it('getSettings lần đầu trả mặc định', async () => {
    const s = await getSettings();
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(s.formula.passThreshold).toBe(70);
    expect(s.setupDone).toBe(false);
  });

  it('addAttempt cập nhật lastDataChangeAt', async () => {
    expect((await getSettings()).lastDataChangeAt).toBeNull();
    await addAttempt(makeAttempt('a1', 'L1', 5, null), null, null);
    expect((await getSettings()).lastDataChangeAt).not.toBeNull();
  });
});
