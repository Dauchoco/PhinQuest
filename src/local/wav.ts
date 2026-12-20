/** Đọc file WAV PCM 16-bit mono (như encodeWav tạo ra) thành mẫu số thực. */
export async function readWav(blob: Blob): Promise<{ samples: Float32Array; sampleRate: number }> {
  const buf = await blob.arrayBuffer();
  const v = new DataView(buf);
  const tag = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (buf.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('Không phải file WAV');
  let o = 12;
  let sampleRate = 16000;
  let channels = 1;
  let bits = 16;
  while (o + 8 <= buf.byteLength) {
    const id = tag(o);
    const size = v.getUint32(o + 4, true);
    if (id === 'fmt ') {
      channels = v.getUint16(o + 10, true);
      sampleRate = v.getUint32(o + 12, true);
      bits = v.getUint16(o + 22, true);
    } else if (id === 'data') {
      if (bits !== 16) throw new Error('Chỉ đọc được WAV 16-bit');
      const n = Math.floor(Math.min(size, buf.byteLength - o - 8) / 2 / channels);
      const samples = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const s = v.getInt16(o + 8 + i * 2 * channels, true);
        samples[i] = s < 0 ? s / 0x8000 : s / 0x7fff;
      }
      return { samples, sampleRate };
    }
    o += 8 + size + (size % 2);
  }
  throw new Error('File WAV không có dữ liệu');
}
