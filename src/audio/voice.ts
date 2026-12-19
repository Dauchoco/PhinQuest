/** rms của một khung ~20 ms */
export const VOICE_THRESHOLD = 0.02;
/** ≥ 5 khung (~100 ms) vượt ngưỡng mới tính là có nói */
export const MIN_VOICED_FRAMES = 5;
/** Giới hạn an toàn mỗi lần nói. Không tự dừng khi im lặng. */
export const MAX_RECORD_MS = 30_000;

export function hasSpeech(frameRms: number[], threshold = VOICE_THRESHOLD, minFrames = MIN_VOICED_FRAMES): boolean {
  let voiced = 0;
  for (const r of frameRms) if (r > threshold && ++voiced >= minFrames) return true;
  return false;
}
