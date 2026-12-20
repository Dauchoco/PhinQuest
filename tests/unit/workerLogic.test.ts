import { describe, expect, it } from 'vitest';
import { createProgressTracker, tokenPieces, chunksToPhrases } from '../../src/local/workerLogic';

describe('tiến độ tải bộ nghe', () => {
  it('không bao giờ lùi khi file lớn bắt đầu tải sau file nhỏ', () => {
    const t = createProgressTracker(80_000_000);
    const seen: number[] = [];
    const pct = (p: { loadedBytes: number; totalBytes: number }) => p.loadedBytes / p.totalBytes;
    seen.push(pct(t.update('config.json', 2_000, 2_000)));
    seen.push(pct(t.update('tokenizer.json', 2_000_000, 2_000_000)));
    seen.push(pct(t.update('encoder.onnx', 1_000_000, 23_000_000)));
    seen.push(pct(t.update('decoder.onnx', 0, 55_000_000)));
    seen.push(pct(t.update('decoder.onnx', 55_000_000, 55_000_000)));
    seen.push(pct(t.update('encoder.onnx', 23_000_000, 23_000_000)));
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    expect(seen[0]).toBeLessThan(0.01);
    expect(seen[seen.length - 1]).toBe(1);
  });
});

describe('chữ của từng mảnh câu mẫu', () => {
  it('ghép dần từ đầu câu nên ký tự nhiều byte không làm lệch các mảnh sau', () => {
    // Bộ giải mã giả: ký tự "é" bị tách làm 2 mảnh byte; giải mã riêng một mảnh ra "\uFFFD".
    const vocab: Record<number, string> = { 1: ' caf', 2: '\u00c3', 3: '\u00a9', 4: ' is', 5: ' good' };
    const decode = (ids: number[]) => {
      const raw = ids.map((i) => vocab[i]).join('');
      return raw.replace('\u00c3\u00a9', 'é').replace(/[\u00c3\u00a9]/g, '\uFFFD');
    };
    const pieces = tokenPieces([1, 2, 3, 4, 5], decode);
    expect(pieces.join('')).toBe(' café is good');
    expect(pieces[3]).toBe(' is');
    expect(pieces[4]).toBe(' good');
  });
});

describe('ghép kết quả Whisper thành câu có người nói', () => {
  it('trả câu kèm người nói (1 hoặc 2) và thời gian ms', () => {
    const sr = 16000;
    const samples = new Float32Array(sr * 4);
    for (let i = 0; i < sr * 2; i++) samples[i] = Math.sin((2 * Math.PI * 110 * i) / sr) * 0.5;
    for (let i = sr * 2; i < sr * 4; i++) samples[i] = Math.sin((2 * Math.PI * 240 * i) / sr) * 0.5;
    const phrases = chunksToPhrases([
      { text: ' Hello.', timestamp: [0.1, 1.5] },
      { text: ' Hi.', timestamp: [2.1, 3.5] },
    ], samples, sr);
    expect(phrases.map((p) => p.text)).toEqual(['Hello.', 'Hi.']);
    expect(phrases.map((p) => p.speaker)).toEqual([1, 2]);
    expect(phrases[1].startMs).toBe(2100);
    expect(phrases[0].words[0]).toEqual({ text: 'Hello.', startMs: 100, endMs: 1500 });
  });
});
