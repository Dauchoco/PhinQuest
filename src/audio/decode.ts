const TARGET_RATE = 16000;

/** Trộn về mono và đổi tần số lấy mẫu về 16 kHz. */
export async function resampleTo16kMono(buf: AudioBuffer): Promise<Float32Array> {
  const length = Math.max(1, Math.round(buf.duration * TARGET_RATE));
  const ctx = new OfflineAudioContext(1, length, TARGET_RATE);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination); // nhiều kênh → 1 kênh: trình duyệt tự trộn
  src.start();
  const out = await ctx.startRendering();
  return out.getChannelData(0).slice();
}

/** Lấy âm thanh của đoạn [startSec, endSec] trong file video, trả PCM 16 kHz mono. */
export async function decodeSegment(
  file: Blob, startSec: number, endSec: number,
): Promise<{ samples: Float32Array; sampleRate: 16000 }> {
  // Giải mã thẳng ở 16 kHz: bộ nhớ chỉ bằng 1/3 so với 48 kHz (trình duyệt giải mã cả file một lần).
  const ctx = new OfflineAudioContext(1, 1, TARGET_RATE);
  {
    const full = await ctx.decodeAudioData(await file.arrayBuffer());
    const rate = full.sampleRate;
    const from = Math.max(0, Math.floor(startSec * rate));
    const to = Math.min(full.length, Math.floor(endSec * rate));
    const len = Math.max(1, to - from);
    const part = new AudioBuffer({ length: len, numberOfChannels: full.numberOfChannels, sampleRate: rate });
    for (let ch = 0; ch < full.numberOfChannels; ch++) {
      part.copyToChannel(full.getChannelData(ch).subarray(from, from + len), ch);
    }
    return { samples: await resampleTo16kMono(part), sampleRate: TARGET_RATE };
  }
}

/** Đọc tiếng cả file một lần, trả PCM 16 kHz mono (dùng khi cắt một video thành nhiều bài). */
export async function decodeAll(file: Blob): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 1, TARGET_RATE);
  const full = await ctx.decodeAudioData(await file.arrayBuffer());
  return resampleTo16kMono(full);
}
