import { useCallback, useEffect, useRef, useState } from 'react';
import { breakGroup, createHistory, mapAll, push, redo, undo, type History } from '../../lesson/history';
import { isTyping } from './isTyping';

/** Trạng thái có hoàn tác / làm lại. set(fn, group): các lần set liền nhau cùng group gộp thành một bước. */
export function useHistory<T>(initial: T, same?: (a: T, b: T) => boolean) {
  const [h, setH] = useState<History<T>>(() => createHistory(initial));
  const sameRef = useRef(same);
  sameRef.current = same;
  const set = useCallback((fn: (v: T) => T, group?: string) => {
    setH((cur) => push(cur, fn(cur.present), { group, same: sameRef.current }));
  }, []);
  return {
    value: h.present,
    set,
    undo: useCallback(() => setH(undo), []),
    redo: useCallback(() => setH(redo), []),
    breakGroup: useCallback(() => setH(breakGroup), []),
    reset: useCallback((v: T) => setH(createHistory(v)), []),
    mapAll: useCallback((f: (v: T) => T) => setH((cur) => mapAll(cur, f)), []),
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}

/** Ctrl+Z hoàn tác; Ctrl+Y hoặc Ctrl+Shift+Z làm lại. Theo phím vật lý để bộ gõ tiếng Việt không làm sai. */
export function useUndoKeys(onUndo: () => void, onRedo: () => void, enabled: boolean) {
  const cb = useRef({ onUndo, onRedo });
  cb.current = { onUndo, onRedo };
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      // Ô chọn (select) không có hoàn tác riêng của trình duyệt nên vẫn dùng hoàn tác của app.
      if (!(e.ctrlKey || e.metaKey) || e.altKey || (isTyping(e.target) && !(e.target instanceof HTMLSelectElement))) return;
      const k = e.code === 'KeyZ' ? 'z' : e.code === 'KeyY' ? 'y' : e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); cb.current.onUndo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); cb.current.onRedo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
