import { describe, expect, it } from 'vitest';
import { probToScore, scoreFromTokenProbs } from '../../src/local/wordProbScore';
import { SpeechError } from '../../src/azure/speechService';
import { wordColor } from '../../src/scoring/formula';

const toks = (pairs: [string, number][]) => pairs.map(([text, prob]) => ({ text, prob }));

describe('probToScore', () => {
  it('đổi xác suất ra thang 0–100', () => {
    expect(probToScore(1)).toBe(100);
    expect(probToScore(0.1)).toBe(60);
    expect(probToScore(0.01)).toBe(20);
    expect(probToScore(0.0001)).toBe(0);
    expect(probToScore(0)).toBe(0);
  });
});

describe('scoreFromTokenProbs', () => {
  const ref = 'Yes, I have a dog.';
  it('một điểm cho mỗi từ của câu mẫu, bỏ dấu câu, đúng thứ tự', () => {
    const r = scoreFromTokenProbs(ref, toks([[' Yes', 0.9], [',', 0.01], [' I', 1], [' have', 0.9], [' a', 1], [' dog', 0.84], ['.', 0.001]]), 0);
    expect(r.words.map((w) => w.word)).toEqual(['Yes', 'I', 'have', 'a', 'dog']);
    expect(r.words.every((w) => w.errorType === 'None')).toBe(true);
    expect(r.components.completeness).toBe(100);
    expect(r.components.prosody).toBeNull();
    expect(r.components.fluency).toBe(100);
  });
  it('từ nói sai → đỏ; từ gần như không có → coi là bỏ sót, giảm "nói đủ từ"', () => {
    const r = scoreFromTokenProbs(ref, toks([[' Yes', 0.9], [',', 0.5], [' I', 0.9], [' have', 0.9], [' a', 0.9], [' dog', 0.05], ['.', 0.5]]), 0);
    const dog = r.words[4];
    expect(dog.errorType).toBe('Mispronunciation');
    expect(wordColor(dog)).toBe('red');
    const r2 = scoreFromTokenProbs(ref, toks([[' Yes', 0.9], [',', 0.5], [' I', 0.001], [' have', 0.002], [' a', 0.9], [' dog', 0.9], ['.', 0.5]]), 0);
    expect(r2.words[1].errorType).toBe('Omission');
    expect(r2.components.completeness).toBe(60);
    expect(r2.components.accuracy).toBeLessThan(r.components.accuracy + 30);
  });
  it('từ gồm nhiều mảnh: lấy trung bình log xác suất các mảnh', () => {
    const r = scoreFromTokenProbs('A pineapple', toks([[' A', 1], [' pine', 0.1], ['apple', 1]]), 0);
    expect(r.words.map((w) => w.word)).toEqual(['A', 'pineapple']);
    expect(r.words[1].accuracy).toBe(probToScore(Math.sqrt(0.1)));
  });
  it('mỗi chỗ ngập ngừng dài trừ điểm trôi chảy', () => {
    const r = scoreFromTokenProbs(ref, toks([[' Yes', 0.9], [' I', 1], [' have', 1], [' a', 1], [' dog', 1]]), 2);
    expect(r.components.fluency).toBe(70);
  });
  it('accuracy là trung bình điểm các từ', () => {
    const r = scoreFromTokenProbs('a b', toks([[' a', 1], [' b', 0.1]]), 0);
    expect(r.components.accuracy).toBe(80);
  });
  it('không có mảnh nào → không có tiếng nói', () => {
    expect(() => scoreFromTokenProbs(ref, [], 0)).toThrow(SpeechError);
  });
});
