import { describe, expect, it } from 'vitest';
import { bestScore, computeScore, isPassed, PRESETS, starsFor, wordColor } from '../../src/scoring/formula';
import type { Attempt, ScoreComponents } from '../../src/db/schema';

const c: ScoreComponents = { accuracy: 80, completeness: 50, fluency: 10, prosody: 10 };

function attempt(score: number | null): Attempt {
  return { id: String(Math.random()), lessonId: 'L', sentenceId: 's', sentenceText: 't', locale: 'en-US', mode: 'practice',
    createdAt: 1, durationSec: 1, recordingId: null, status: score === null ? 'pending' : 'scored',
    components: score === null ? null : { accuracy: score, completeness: score, fluency: score, prosody: score }, words: [], raw: null };
}

describe('computeScore', () => {
  it('mức Mới bắt đầu: 70% phát âm + 30% đầy đủ', () => {
    expect(computeScore(c, PRESETS.beginner)).toBe(71);
  });
  it('bỏ thành phần null và chia lại trọng số', () => {
    expect(computeScore({ ...c, prosody: null }, PRESETS.advanced)).toBe(55);
  });
  it('tắt hết thì lấy điểm phát âm', () => {
    const off = { ...PRESETS.beginner, enabled: { accuracy: false, completeness: false, fluency: false, prosody: false } };
    expect(computeScore(c, off)).toBe(80);
  });
  it('bật nhưng trọng số 0 thì như tắt', () => {
    const f = { ...PRESETS.advanced, weights: { accuracy: 0, completeness: 0, fluency: 0, prosody: 0 } };
    expect(computeScore(c, f)).toBe(80);
  });
});

describe('isPassed / starsFor / wordColor / bestScore', () => {
  it('đạt từ mốc trở lên', () => {
    expect(isPassed(70, PRESETS.beginner)).toBe(true);
    expect(isPassed(69, PRESETS.beginner)).toBe(false);
  });
  it('ranh giới sao', () => {
    expect([39, 40, 54, 55, 69, 70, 84, 85, 100].map(starsFor)).toEqual([1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('màu từ', () => {
    expect(wordColor({ word: 'a', errorType: 'Omission', accuracy: 0 })).toBe('red');
    expect(wordColor({ word: 'a', errorType: 'Mispronunciation', accuracy: 90 })).toBe('red');
    expect(wordColor({ word: 'a', errorType: 'None', accuracy: 59 })).toBe('red');
    expect(wordColor({ word: 'a', errorType: 'None', accuracy: 75 })).toBe('orange');
    expect(wordColor({ word: 'a', errorType: 'None', accuracy: 90 })).toBe('green');
  });
  it('bestScore bỏ qua lượt chờ chấm', () => {
    expect(bestScore([attempt(null), attempt(60), attempt(72)], PRESETS.beginner)).toBe(72);
    expect(bestScore([attempt(null)], PRESETS.beginner)).toBeNull();
  });
});
