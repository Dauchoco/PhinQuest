import { describe, expect, it } from 'vitest';
import { encodeWav } from '../../src/audio/wav';

describe('encodeWav', () => {
  it('ghi header RIFF và mẫu PCM16 đúng', async () => {
    const blob = encodeWav(new Float32Array([0, 1, -1]), 16000);
    const buf = new DataView(await blob.arrayBuffer());
    expect(buf.byteLength).toBe(44 + 6);
    expect(String.fromCharCode(buf.getUint8(0), buf.getUint8(1), buf.getUint8(2), buf.getUint8(3))).toBe('RIFF');
    expect(buf.getUint32(24, true)).toBe(16000);
    expect(buf.getUint16(22, true)).toBe(1);
    expect(buf.getInt16(44, true)).toBe(0);
    expect(buf.getInt16(46, true)).toBe(32767);
    expect(buf.getInt16(48, true)).toBe(-32768);
    expect(blob.type).toBe('audio/wav');
  });
});
