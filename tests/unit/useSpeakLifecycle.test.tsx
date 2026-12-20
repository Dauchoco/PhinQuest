import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const rec = vi.hoisted(() => ({ signals: [] as AbortSignal[] }));
const score = vi.hoisted(() => ({ resolve: null as null | ((a: unknown) => void), calls: 0 }));

vi.mock('../../src/audio/recorder', () => ({
  recordUtterance: (o: { signal: AbortSignal }) => {
    rec.signals.push(o.signal);
    return new Promise((r) => {
      o.signal.addEventListener('abort', () => r({ kind: 'ok', wav: new Blob(['w']), opus: new Blob(['o']), durationSec: 1 }), { once: true });
    });
  },
}));
vi.mock('../../src/lesson/practiceSession', () => ({
  scoreAndSave: () => { score.calls++; return new Promise((r) => { score.resolve = r; }); },
}));

import { useSpeak } from '../../src/ui/kid/useSpeak';
import type { Lesson, Sentence } from '../../src/db/schema';

beforeEach(() => { rec.signals.length = 0; score.resolve = null; score.calls = 0; });

describe('useSpeak: rời trang và chuyển câu', () => {
  it('rời trang khi đang ghi → tắt micro ngay, không lưu lượt nói', async () => {
    const { result, unmount } = renderHook(() => useSpeak(() => {}));
    act(() => { void result.current.start({} as Lesson, {} as Sentence, 'practice'); });
    await waitFor(() => expect(rec.signals.length).toBe(1));
    unmount();
    expect(rec.signals[0].aborted).toBe(true);
    await new Promise((r) => setTimeout(r, 10));
    expect(score.calls).toBe(0);
  });

  it('chuyển câu khi đang chấm → lượt đã lưu vẫn được tính vào tiến độ', async () => {
    const saved: unknown[] = [];
    const { result } = renderHook(() => useSpeak((a) => { saved.push(a); }));
    act(() => { void result.current.start({} as Lesson, {} as Sentence, 'practice'); });
    await waitFor(() => expect(rec.signals.length).toBe(1));
    act(() => { result.current.finish(); });
    await waitFor(() => expect(result.current.phase.kind).toBe('scoring'));
    act(() => { result.current.cancel(); });
    const attempt = { id: 'x' };
    await act(async () => { score.resolve!(attempt); await Promise.resolve(); });
    expect(saved).toEqual([attempt]);
    expect(result.current.phase.kind).toBe('idle');
  });
});
