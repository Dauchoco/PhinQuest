import { describe, expect, it } from 'vitest';
import { phrasesToSentences } from '../../src/lesson/segment';
import { parseFastTranscription } from '../../src/azure/azureSpeech';
import type { RawPhrase } from '../../src/azure/speechService';
import sample from '../fixtures/transcribe-sample.json';

function phrase(speaker: number | null, text: string, startMs: number): RawPhrase {
  const tokens = text.split(/\s+/);
  return {
    speaker, startMs, endMs: startMs + tokens.length * 500, text,
    words: tokens.map((t, i) => ({ text: t.replace(/[.?!,]$/, ''), startMs: startMs + i * 500, endMs: startMs + i * 500 + 400 })),
  };
}

describe('phrasesToSentences', () => {
  it('tách một phrase thành hai câu theo dấu câu', () => {
    const s = phrasesToSentences('L', [phrase(1, 'Hello. How are you?', 0)], 0);
    expect(s.map((x) => x.text)).toEqual(['Hello.', 'How are you?']);
    expect(s.map((x) => x.speaker)).toEqual(['A', 'A']);
    expect(s[1].startSec).toBeCloseTo(0.5);
    expect(s[0].endSec).toBeCloseTo(0.4);
    expect(s[1].words?.map((w) => w.text)).toEqual(['How', 'are', 'you?']);
  });

  it('gán A/B theo thứ tự gặp người nói', () => {
    const s = phrasesToSentences('L', [phrase(1, 'One.', 0), phrase(2, 'Two.', 1000), phrase(1, 'Three.', 2000)], 0);
    expect(s.map((x) => x.speaker)).toEqual(['A', 'B', 'A']);
    const t = phrasesToSentences('L', [phrase(7, 'One.', 0), phrase(3, 'Two.', 1000)], 0);
    expect(t.map((x) => x.speaker)).toEqual(['A', 'B']);
  });

  it('thiếu thông tin người nói → xen kẽ', () => {
    const s = phrasesToSentences('L', [phrase(null, 'One.', 0), phrase(null, 'Two.', 1000), phrase(null, 'Three.', 2000)], 0);
    expect(s.map((x) => x.speaker)).toEqual(['A', 'B', 'A']);
  });

  it('cộng offsetSec vào mọi thời gian', () => {
    const s = phrasesToSentences('L', [phrase(1, 'Hi there.', 1000)], 30);
    expect(s[0].startSec).toBeCloseTo(31);
    expect(s[0].words![0].startSec).toBeCloseTo(31);
  });

  it('order liên tiếp từ 0, id khác nhau, lessonId đúng', () => {
    const s = phrasesToSentences('L9', [phrase(1, 'A. B. C.', 0)], 0);
    expect(s.map((x) => x.order)).toEqual([0, 1, 2]);
    expect(new Set(s.map((x) => x.id)).size).toBe(3);
    expect(s.every((x) => x.lessonId === 'L9')).toBe(true);
  });

  it('số từ không khớp chữ của phrase → giữ cả phrase thành một câu', () => {
    const p: RawPhrase = { speaker: 1, startMs: 0, endMs: 2000, text: "It's 5 o'clock. Bye.", words: [
      { text: "it's", startMs: 0, endMs: 300 }, { text: 'five', startMs: 300, endMs: 600 },
      { text: "o'clock", startMs: 600, endMs: 1200 }, { text: 'bye', startMs: 1400, endMs: 1800 }, { text: 'extra', startMs: 1800, endMs: 2000 } ] };
    const s = phrasesToSentences('L', [p], 0);
    expect(s).toHaveLength(1);
    expect(s[0].text).toBe("It's 5 o'clock. Bye.");
    expect(s[0].startSec).toBe(0);
    expect(s[0].endSec).toBe(2);
  });

  it('mẫu từ tài liệu → không câu rỗng, thời gian tăng dần', () => {
    const s = phrasesToSentences('L', parseFastTranscription(sample), 0);
    expect(s.map((x) => x.text)).toEqual(['Hello.', "What's your name?", 'My name is Lily.', 'Nice to meet you.']);
    expect(s.map((x) => x.speaker)).toEqual(['A', 'A', 'B', 'B']);
    for (let i = 1; i < s.length; i++) expect(s[i].startSec).toBeGreaterThanOrEqual(s[i - 1].endSec);
  });
});
