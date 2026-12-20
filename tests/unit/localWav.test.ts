import { describe, expect, it } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
import { encodeWav } from '../../src/audio/wav';
import { readWav } from '../../src/local/wav';

globalThis.Blob = NodeBlob as unknown as typeof Blob;

describe('readWav', () => {
  it('đọc lại đúng file WAV PCM16 do encodeWav tạo', async () => {
    const pcm = Float32Array.from([0, 0.5, -0.5, 0.25, -1]);
    const r = await readWav(encodeWav(pcm, 16000));
    expect(r.sampleRate).toBe(16000);
    expect(Array.from(r.samples).map((x) => Math.round(x * 100) / 100)).toEqual([0, 0.5, -0.5, 0.25, -1]);
  });
  it('file không phải WAV → báo lỗi', async () => {
    await expect(readWav(new Blob(['hello']))).rejects.toThrow();
  });
});
