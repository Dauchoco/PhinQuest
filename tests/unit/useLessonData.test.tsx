import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const gate = vi.hoisted(() => ({ release: null as null | (() => void) }));
vi.mock('../../src/db/db', () => ({
  getLesson: async () => ({ id: 'l1', videoId: 'v1', status: 'ready' }),
  getVideo: () => new Promise((r) => { gate.release = () => r({ id: 'v1', blob: new Blob(['x']) }); }),
  listSentences: async () => [],
  listAttempts: async () => [],
}));

import { useLessonData } from '../../src/ui/kid/useLessonData';

describe('useLessonData', () => {
  it('rời trang khi video còn đang nạp → không giữ video trong bộ nhớ', async () => {
    const created: string[] = [];
    const revoked: string[] = [];
    URL.createObjectURL = vi.fn(() => { const u = `blob:${created.length}`; created.push(u); return u; });
    URL.revokeObjectURL = vi.fn((u: string) => { revoked.push(u); });
    const { unmount } = renderHook(() => useLessonData('l1'));
    await vi.waitFor(() => expect(gate.release).not.toBeNull());
    unmount();
    gate.release!();
    await new Promise((r) => setTimeout(r, 20));
    expect(created.filter((u) => !revoked.includes(u))).toEqual([]);
  });
});
