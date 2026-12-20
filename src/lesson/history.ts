/** Lịch sử hoàn tác dạng ảnh chụp trạng thái. group: các thao tác liền nhau cùng nhóm (kéo, gõ) gộp thành một bước. */
export interface History<T> { past: T[]; present: T; future: T[]; group: string | null }

export const HISTORY_LIMIT = 100;

export function createHistory<T>(v: T): History<T> {
  return { past: [], present: v, future: [], group: null };
}

export function push<T>(h: History<T>, next: T, opts: { group?: string; same?: (a: T, b: T) => boolean; limit?: number } = {}): History<T> {
  const same = opts.same ?? Object.is;
  if (same(h.present, next)) return h;
  const group = opts.group ?? null;
  if (group !== null && group === h.group) return { ...h, present: next, future: [] };
  const limit = opts.limit ?? HISTORY_LIMIT;
  return { past: [...h.past, h.present].slice(-limit), present: next, future: [], group };
}

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], group: null };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), group: null };
}

export function breakGroup<T>(h: History<T>): History<T> {
  return h.group === null ? h : { ...h, group: null };
}

/** Đổi mọi bước (vd. thay video: mọi bước đều phải mang video mới). */
export function mapAll<T>(h: History<T>, f: (v: T) => T): History<T> {
  return { past: h.past.map(f), present: f(h.present), future: h.future.map(f), group: h.group };
}
