import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { retryPending } from '../../src/lesson/pendingRetry';
import { addAttempt, closeAppDb, getPendingWav, listAttempts } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';
import type { Attempt } from '../../src/db/schema';

const pending = (id: string): Attempt => ({ id, lessonId: 'L', sentenceId: 's', sentenceText: 'Hello there.', locale: 'en-US',
  mode: 'practice', createdAt: 1, durationSec: 1, recordingId: null, status: 'pending', components: null, words: [], raw: null });

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  await addAttempt(pending('p1'), null, new Blob(['w1']));
  await addAttempt(pending('p2'), null, new Blob(['w2']));
});

describe('retryPending', () => {
  it('chấm lại thành công → xoá âm thanh chờ', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: [77] });
    expect(await retryPending()).toEqual({ scored: 2, stillPending: 0 });
    const all = await listAttempts();
    expect(all.every((a) => a.status === 'scored' && a.components?.accuracy === 77)).toBe(true);
    expect(await getPendingWav('p1')).toBeUndefined();
  });
  it('vẫn mất mạng → giữ nguyên', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: ['network'] });
    expect(await retryPending()).toEqual({ scored: 0, stillPending: 2 });
    expect(await getPendingWav('p2')).toBeDefined();
  });
  it('lỗi riêng của một lượt (không rõ) → bỏ qua lượt đó, vẫn chấm các lượt sau', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: ['unknown', 80] });
    expect(await retryPending()).toEqual({ scored: 1, stillPending: 1 });
    expect((await listAttempts()).filter((a) => a.status === 'scored')).toHaveLength(1);
    expect(await getPendingWav('p1')).toBeDefined();
  });
  it('Azure không nghe ra tiếng → bỏ lượt thử đó', async () => {
    window.__speechServiceOverride = createMockSpeech({ assessScores: ['no-speech', 80] });
    expect(await retryPending()).toEqual({ scored: 1, stillPending: 0 });
    expect(await listAttempts()).toHaveLength(1);
  });
});
