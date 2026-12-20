import { describe, expect, it } from 'vitest';
import { chunksToSentences } from '../../src/local/sentences';

const c = (text: string, s: number, e: number | null) => ({ text, timestamp: [s, e] as [number, number | null] });

describe('chunksToSentences', () => {
  it('ghép từ thành câu theo dấu . ? !, giữ thời gian từng từ', () => {
    const out = chunksToSentences([c(' Do', 1.5, 1.7), c(' you?', 1.7, 2), c(' Yes,', 3, 3.3), c(' I', 3.4, 3.5), c(' do."', 3.5, 4)], 10);
    expect(out.map((s) => s.text)).toEqual(['Do you?', 'Yes, I do."']);
    expect(out[0]).toMatchObject({ startSec: 1.5, endSec: 2 });
    expect(out[1].words.map((w) => w.text)).toEqual(['Yes,', 'I', 'do."']);
    expect(out[1].words[0]).toEqual({ text: 'Yes,', startSec: 3, endSec: 3.3 });
  });
  it('câu cuối không có dấu chấm vẫn là một câu; thời gian kết thúc thiếu thì lấy từ sau hoặc hết đoạn', () => {
    const out = chunksToSentences([c(' Hello', 0, null), c(' there', 0.5, null)], 2);
    expect(out).toHaveLength(1);
    expect(out[0].words[0].endSec).toBe(0.5);
    expect(out[0].endSec).toBe(2);
  });
  it('bỏ từ rỗng và chú thích kiểu [MUSIC]', () => {
    const out = chunksToSentences([c(' [MUSIC]', 0, 1), c(' ', 1, 1), c(' Hi.', 1, 1.4)], 3);
    expect(out.map((s) => s.text)).toEqual(['Hi.']);
  });
  it('không có gì → rỗng', () => expect(chunksToSentences([], 1)).toEqual([]));
});
