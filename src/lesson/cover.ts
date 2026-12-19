import type { SubtitleCover } from '../db/schema';

export const DEFAULT_COVER: SubtitleCover = { enabled: false, x: 0, y: 0.8, w: 1, h: 0.18 };
const MIN = 0.05;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Kéo ô che; dx, dy là tỷ lệ của khung hình. Không ra khỏi khung. */
export function moveCover(c: SubtitleCover, dx: number, dy: number): SubtitleCover {
  return { ...c, x: clamp(c.x + dx, 0, 1 - c.w), y: clamp(c.y + dy, 0, 1 - c.h) };
}

/** Đổi cỡ ô che từ góc dưới phải; tối thiểu 0.05, không vượt mép. */
export function resizeCover(c: SubtitleCover, dw: number, dh: number): SubtitleCover {
  return { ...c, w: clamp(c.w + dw, MIN, 1 - c.x), h: clamp(c.h + dh, MIN, 1 - c.y) };
}
