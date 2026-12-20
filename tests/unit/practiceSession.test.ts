import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { reviewQueue, scoreAndSave, sentenceStatus } from '../../src/lesson/practiceSession';
import { closeAppDb, getPendingWav, getRecording, listAttempts } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';
import { SpeechError } from '../../src/azure/speechService';
import { PRESETS } from '../../src/scoring/formula';
import type { Attempt, Lesson, Sentence } from '../../src/db/schema';
import { DEFAULT_COVER } from '../../src/lesson/cover';

const lesson: Lesson = { id: 'L1', title: 't', status: 'ready', createdAt: 1, updatedAt: 1, videoId: 'V', videoFileName: 'v.mp4',
  rangeStartSec: 0, rangeEndSec: 10, coverImage: null, speakerNames: { A: 'A', B: 'B' }, locale: 'en-GB', subtitleCover: DEFAULT_COVER };
const sentence: Sentence = { id: 's1', lessonId: 'L1', order: 0, speaker: 'A', startSec: 0, endSec: 1, text: 'I have a dog.', words: null };
const rec = { kind: 'ok' as const, wav: new Blob(['wav']), opus: new Blob(['opus']), durationSec: 2 };

const att = (sentenceId: string, score: number | null): Attempt => ({ id: crypto.randomUUID(), lessonId: 'L1', sentenceId, sentenceText: 'x',
  locale: 'en-US', mode: 'practice', createdAt: 1, durationSec: 1, recordingId: null, status: score === null ? 'pending' : 'scored',
  components: score === null ? null : { accuracy: score, completeness: score, fluency: score, prosody: score }, words: [], raw: null });

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
});

describe('scoreAndSave', () => {
  it('bộ chấm treo quá lâu → lưu dạng chờ chấm, bé không bị kẹt', async () => {
    window.__speechServiceOverride = { ...createMockSpeech(), assess: () => new Promise(() => {}) };
    const a = await scoreAndSave({ lesson, sentence, mode: 'practice', rec, timeoutMs: 50 });
    expect(a.status).toBe('pending');
    expect(await getPendingWav(a.id)).toBeDefined();
  });

  it('chấm được → lượt thử đã chấm, có bản ghi, giữ chữ câu lúc đó', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: [88] });
    const a = await scoreAndSave({ lesson, sentence, mode: 'practice', rec });
    expect(a.status).toBe('scored');
    expect(a.components?.accuracy).toBe(88);
    expect(a.sentenceText).toBe('I have a dog.');
    expect(a.locale).toBe('en-GB');
    expect(a.recordingId).not.toBeNull();
    expect(await getRecording(a.recordingId!)).toBeDefined();
    expect(await listAttempts()).toHaveLength(1);
  });

  it('Azure hết hạn mức → lượt thử chờ chấm, giữ âm thanh để chấm sau', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: ['quota'] });
    const a = await scoreAndSave({ lesson, sentence, mode: 'roleplay', rec });
    expect(a.status).toBe('pending');
    expect(a.components).toBeNull();
    expect(a.mode).toBe('roleplay');
    expect(await getPendingWav(a.id)).toBeDefined();
  });

  it('Azure không nghe thấy gì → ném no-speech và không lưu', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: ['no-speech'] });
    await expect(scoreAndSave({ lesson, sentence, mode: 'practice', rec })).rejects.toBeInstanceOf(SpeechError);
    expect(await listAttempts()).toHaveLength(0);
  });
});

describe('sentenceStatus / reviewQueue', () => {
  const f = PRESETS.beginner;
  it('trạng thái câu theo lần tốt nhất', () => {
    expect(sentenceStatus([], f)).toBe('untried');
    expect(sentenceStatus([att('s', 65)], f)).toBe('tried');
    expect(sentenceStatus([att('s', null)], f)).toBe('tried');
    expect(sentenceStatus([att('s', 65), att('s', 72)], f)).toBe('passed');
  });
  it('hàng ôn bỏ câu đã đạt, giữ thứ tự', () => {
    const ss = ['a', 'b', 'c', 'd'].map((id, order) => ({ ...sentence, id, order }));
    const attempts = [att('a', 90), att('b', 50), att('d', null)];
    expect(reviewQueue(ss, attempts, f)).toEqual(['b', 'c', 'd']);
  });
});
