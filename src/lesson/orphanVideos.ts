import { deleteVideo, listLessons, listVideoIds } from '../db/db';

/** Dấu "đang thêm video" sống quá lâu thì coi như tab đó đã đóng. */
const STALE_MS = 6 * 3600_000;
const key = (videoId: string) => `importing:${videoId}`;

/** Đánh dấu video đang được thêm (để tab khác không dọn nhầm). */
export function markImporting(videoId: string): void {
  try { localStorage.setItem(key(videoId), String(Date.now())); } catch { /* không có localStorage thì thôi */ }
}
export function unmarkImporting(videoId: string): void {
  try { localStorage.removeItem(key(videoId)); } catch { /* bỏ qua */ }
}

function isImporting(videoId: string): boolean {
  try {
    const t = Number(localStorage.getItem(key(videoId)));
    if (!t) return false;
    if (Date.now() - t > STALE_MS) { localStorage.removeItem(key(videoId)); return false; }
    return true;
  } catch { return false; }
}

/**
 * Xoá video không bài nào dùng (sót lại khi tab bị đóng hoặc trình duyệt sập lúc đang thêm bài).
 * Trả số video đã xoá.
 */
export async function cleanupOrphanVideos(): Promise<number> {
  const used = new Set((await listLessons()).map((l) => l.videoId).filter(Boolean));
  let removed = 0;
  for (const id of await listVideoIds()) {
    if (used.has(id) || isImporting(id)) continue;
    await deleteVideo(id);
    removed++;
  }
  return removed;
}
