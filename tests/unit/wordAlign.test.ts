import { describe, expect, it } from 'vitest';
import { alignWords } from '../../src/lesson/wordAlign';
import type { WordScore, WordTiming } from '../../src/db/schema';

const timings: WordTiming[] = ['Yes,', 'I', 'have', 'a', 'dog.'].map((t, i) => ({ text: t, startSec: i, endSec: i + 0.5 }));
const scored = (pairs: [string, number, string?][]): WordScore[] => pairs.map(([word, accuracy, errorType = 'None']) => ({ word, accuracy, errorType }));

describe('alignWords', () => {
  it('ghép điểm vào chữ của câu theo thứ tự, bỏ từ thừa', () => {
    const r = alignWords('Yes, I have a dog.', timings, scored([['yes', 95], ['i', 90], ['um', 0, 'Insertion'], ['have', 70], ['a', 0, 'Omission'], ['dog', 40, 'Mispronunciation']]));
    expect(r.map((w) => w.text)).toEqual(['Yes,', 'I', 'have', 'a', 'dog.']);
    expect(r.map((w) => w.color)).toEqual(['green', 'green', 'orange', 'red', 'red']);
    expect(r[4].timing).toEqual({ text: 'dog.', startSec: 4, endSec: 4.5 });
  });
  it('chưa có điểm → không màu', () => {
    expect(alignWords('Yes, I have a dog.', timings, []).every((w) => w.color === null)).toBe(true);
  });
  it('số từ không khớp → hiện chữ của câu, không màu, không thời gian lệch', () => {
    const r = alignWords("It's five.", null, scored([['it', 90], ['is', 90], ['five', 90]]));
    expect(r.map((w) => w.text)).toEqual(["It's", 'five.']);
    expect(r.every((w) => w.timing === null)).toBe(true);
  });
});
