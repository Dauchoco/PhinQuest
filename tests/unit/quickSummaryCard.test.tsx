import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QuickSummaryCard } from '../../src/ui/parent/DashboardPage';
import { PRESETS } from '../../src/scoring/formula';
import type { Attempt, Sentence } from '../../src/db/schema';

const sentence: Sentence = { id: 's1', lessonId: 'L', order: 0, speaker: 'A', startSec: 0, endSec: 1, text: 'Hi there', words: null };
const kid = { id: 'a1', recordingId: 'r1' } as Attempt;
const q = { tries: 3, sessions: 1, passedSentences: 0, hardest: { sentence, best: 40, tries: 2, kid }, words: [], latest: null };

describe('thẻ Tóm tắt', () => {
  it('bài thiếu video → không hiện nút Giọng mẫu, vẫn nghe được giọng con', () => {
    render(<QuickSummaryCard q={q} range="week" formula={PRESETS.beginner} hasVideo={() => false} onPlayNative={() => {}} onPlayKid={() => {}} />);
    expect(screen.queryByRole('button', { name: /Giọng mẫu/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Giọng con/ })).toBeInTheDocument();
  });
  it('bài có video → có nút Giọng mẫu', () => {
    render(<QuickSummaryCard q={q} range="week" formula={PRESETS.beginner} hasVideo={() => true} onPlayNative={() => {}} onPlayKid={() => {}} />);
    expect(screen.getByRole('button', { name: /Giọng mẫu/ })).toBeInTheDocument();
  });
});
