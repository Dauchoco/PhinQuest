import { describe, expect, it } from 'vitest';
import { assignSpeakers, countLongPauses, estimatePitch } from '../../src/local/diarize';

const SR = 16000;
/** Tiếng "giả" có hài: tần số cơ bản f0 + các hài, độ to 0.3 */
function voice(f0: number, sec: number): Float32Array {
  const out = new Float32Array(Math.round(sec * SR));
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    out[i] = 0.3 * (Math.sin(2 * Math.PI * f0 * t) + 0.5 * Math.sin(4 * Math.PI * f0 * t) + 0.25 * Math.sin(6 * Math.PI * f0 * t)) / 1.75;
  }
  return out;
}
const silence = (sec: number) => new Float32Array(Math.round(sec * SR));
function concat(parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
/** Dựng âm thanh từ danh sách cao độ, mỗi câu 1 s cách nhau 0.5 s; trả về đoạn thời gian từng câu. */
function dialog(f0s: number[]) {
  const parts: Float32Array[] = [];
  const segs: { startSec: number; endSec: number }[] = [];
  let t = 0;
  for (const f of f0s) {
    parts.push(voice(f, 1)); segs.push({ startSec: t, endSec: t + 1 }); t += 1;
    parts.push(silence(0.5)); t += 0.5;
  }
  return { pcm: concat(parts), segs };
}

describe('estimatePitch', () => {
  it('đo được cao độ cơ bản', () => {
    expect(estimatePitch(voice(120, 1), SR)).toBeGreaterThan(115);
    expect(estimatePitch(voice(120, 1), SR)).toBeLessThan(125);
    expect(estimatePitch(voice(230, 1), SR)).toBeGreaterThan(220);
    expect(estimatePitch(voice(230, 1), SR)).toBeLessThan(240);
    expect(estimatePitch(silence(1), SR)).toBeNull();
  });
});

describe('assignSpeakers', () => {
  it('giọng trầm và giọng cao xen kẽ → 1,2,1,2', () => {
    const { pcm, segs } = dialog([110, 220, 115, 225]);
    expect(assignSpeakers(segs, pcm, SR)).toEqual([1, 2, 1, 2]);
  });
  it('người nói trước là 1, kể cả khi một người nói liền hai câu', () => {
    const { pcm, segs } = dialog([220, 110, 112, 218]);
    expect(assignSpeakers(segs, pcm, SR)).toEqual([1, 2, 2, 1]);
  });
  it('hai giọng giống nhau → xếp xen kẽ', () => {
    const { pcm, segs } = dialog([150, 152, 149, 151]);
    expect(assignSpeakers(segs, pcm, SR)).toEqual([1, 2, 1, 2]);
  });
  it('câu không đo được cao độ thì theo xen kẽ với câu trước', () => {
    const { pcm, segs } = dialog([110, 220, 110]);
    const withSilent = [...segs, { startSec: 100, endSec: 101 }];
    expect(assignSpeakers(withSilent, pcm, SR)).toEqual([1, 2, 1, 2]);
  });
  it('không có câu nào → rỗng', () => {
    expect(assignSpeakers([], new Float32Array(0), SR)).toEqual([]);
  });
});

describe('countLongPauses', () => {
  it('chỉ đếm khoảng lặng ≥ 0,6 s nằm giữa hai đoạn có tiếng', () => {
    expect(countLongPauses(concat([silence(1), voice(150, 0.5), silence(1), voice(150, 0.5), silence(0.3), voice(150, 0.5), silence(2)]), SR)).toBe(1);
    expect(countLongPauses(concat([voice(150, 0.5), silence(0.4), voice(150, 0.5)]), SR)).toBe(0);
    expect(countLongPauses(silence(2), SR)).toBe(0);
  });
});

describe('assignSpeakers với giọng nói tổng hợp (espeak nam / nữ)', () => {
  it('hội thoại dialog-speech.wav → A, B, A, B', async () => {
    const { readFileSync } = await import('node:fs');
    const { Blob: NodeBlob } = await import('node:buffer');
    const { readWav } = await import('../../src/local/wav');
    const bytes = readFileSync('tests/fixtures/speech/dialog-speech.wav');
    const { samples, sampleRate } = await readWav(new NodeBlob([bytes]) as unknown as Blob);
    // thời gian câu theo Whisper (thử ngày 20/12)
    const segs = [{ startSec: 1.58, endSec: 3.0 }, { startSec: 4.0, endSec: 6.0 }, { startSec: 6.6, endSec: 8.0 }, { startSec: 8.94, endSec: 10.0 }, { startSec: 10.6, endSec: 12.0 }];
    expect(assignSpeakers(segs, samples, sampleRate)).toEqual([1, 2, 1, 2, 2]);
  });
});
