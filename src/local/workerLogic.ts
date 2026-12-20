import type { LoadProgress, RawPhrase } from '../azure/speechService';
import { assignSpeakers } from './diarize';
import { chunksToSentences, type WhisperChunk } from './sentences';

/**
 * Cộng tiến độ tải nhiều file. Tổng lấy ít nhất bằng dung lượng ước tính, và số đã tải không lùi,
 * nên thanh tiến độ không nhảy ngược khi file lớn bắt đầu tải sau file nhỏ.
 */
export function createProgressTracker(expectedTotal: number) {
  const files = new Map<string, { loaded: number; total: number }>();
  let lastPct = 0;
  return {
    update(file: string, loaded: number, total: number): LoadProgress {
      files.set(file, { loaded, total });
      let l = 0;
      let t = 0;
      for (const f of files.values()) { l += f.loaded; t += f.total; }
      const totalBytes = Math.max(t, expectedTotal);
      const pct = Math.max(lastPct, Math.min(1, l / totalBytes));
      lastPct = pct;
      // Xong hết các file đã biết và đã quá ước tính thì báo đủ 100%.
      const done = l >= t && t >= expectedTotal;
      return { loadedBytes: done ? totalBytes : pct * totalBytes, totalBytes };
    },
  };
}

/**
 * Chữ của từng mảnh (token) trong câu mẫu: giải mã dần từ đầu câu rồi lấy phần mới thêm,
 * vì giải mã riêng một mảnh của ký tự nhiều byte cho ra ký tự hỏng và làm lệch vị trí các từ sau.
 */
export function tokenPieces(ids: number[], decode: (ids: number[]) => string): string[] {
  const out: string[] = [];
  let prev = '';
  let pending = 0; // số mảnh đang dở một ký tự nhiều byte
  for (let i = 0; i < ids.length; i++) {
    const text = decode(ids.slice(0, i + 1));
    if (text.endsWith('\uFFFD')) { out.push(''); pending++; continue; }
    out.push(text.slice(prev.length));
    prev = text;
    pending = 0;
  }
  if (pending > 0) for (let k = out.length - pending; k < out.length; k++) out[k] = '';
  return out;
}

/** Kết quả Whisper → câu có người nói (chạy trong Worker để trang không bị đứng). */
export function chunksToPhrases(chunks: WhisperChunk[], samples: Float32Array, sr: number): RawPhrase[] {
  const sentences = chunksToSentences(chunks, samples.length / sr);
  const speakers = assignSpeakers(sentences, samples, sr);
  return sentences.map((s, i) => ({
    speaker: speakers[i],
    startMs: Math.round(s.startSec * 1000),
    endMs: Math.round(s.endSec * 1000),
    text: s.text,
    words: s.words.map((w) => ({ text: w.text, startMs: Math.round(w.startSec * 1000), endMs: Math.round(w.endSec * 1000) })),
  }));
}
