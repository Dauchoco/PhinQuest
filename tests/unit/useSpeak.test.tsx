import { describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';

vi.mock('../../src/audio/recorder', () => ({
  recordUtterance: async () => ({ kind: 'ok', wav: new Blob(['w']), opus: new Blob(['o']), durationSec: 1 }),
}));
vi.mock('../../src/lesson/practiceSession', () => ({
  scoreAndSave: async () => { throw new DOMException('full', 'QuotaExceededError'); },
}));

import { useSpeak } from '../../src/ui/kid/useSpeak';
import { SpeakProblem } from '../../src/ui/kid/SpeakProblem';
import type { Lesson, Sentence } from '../../src/db/schema';

describe('lỗi khi lưu lượt nói', () => {
  it('máy hết chỗ lưu → không báo là lỗi micro, có lời dặn cho người lớn', async () => {
    const { result } = renderHook(() => useSpeak(() => {}));
    await act(async () => { await result.current.start({} as Lesson, {} as Sentence, 'practice'); });
    const ph = result.current.phase;
    expect(ph.kind).toBe('save-error');
    render(<SpeakProblem phase={ph} />);
    expect(screen.queryByText(/Micro chưa bật/)).toBeNull();
    expect(screen.getByText(/Chưa lưu được/)).toBeInTheDocument();
    expect(screen.getByText(/hết chỗ lưu/)).toBeInTheDocument();
  });
  it('lỗi micro vẫn hiện như cũ', () => {
    render(<SpeakProblem phase={{ kind: 'mic-error', message: 'Bấm ổ khoá…' }} />);
    expect(screen.getByText(/Micro chưa bật/)).toBeInTheDocument();
    expect(screen.getByText(/Bấm ổ khoá/)).toBeInTheDocument();
  });
});
