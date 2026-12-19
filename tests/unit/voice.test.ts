import { describe, expect, it } from 'vitest';
import { hasSpeech, MAX_RECORD_MS } from '../../src/audio/voice';

describe('hasSpeech', () => {
  it('im lặng hoàn toàn → không có tiếng nói', () => {
    expect(hasSpeech(new Array(200).fill(0))).toBe(false);
  });
  it('4 khung to → chưa đủ', () => {
    expect(hasSpeech([...new Array(50).fill(0), 0.1, 0.1, 0.1, 0.1])).toBe(false);
  });
  it('5 khung to rải rác → có tiếng nói', () => {
    expect(hasSpeech([0.1, 0, 0.1, 0, 0.1, 0, 0.1, 0, 0.1])).toBe(true);
  });
  it('tiếng ồn nhỏ kéo dài → không tính', () => {
    expect(hasSpeech(new Array(100).fill(0.01))).toBe(false);
  });
  it('giới hạn an toàn là 30 giây', () => {
    expect(MAX_RECORD_MS).toBe(30_000);
  });
});
