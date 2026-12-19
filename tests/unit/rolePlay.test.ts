import { describe, expect, it } from 'vitest';
import { buildRolePlaySteps, lessonProgressForKid, visibleLessons } from '../../src/lesson/rolePlay';
import type { Attempt, Lesson, Sentence } from '../../src/db/schema';
import { DEFAULT_COVER } from '../../src/lesson/cover';
import { PRESETS } from '../../src/scoring/formula';

const ss = (speakers: string): Sentence[] => speakers.split('').map((sp, i) => ({
  id: `${sp}${i + 1}`, lessonId: 'L', order: i, speaker: sp, startSec: i, endSec: i + 1, text: 't', words: null,
}));
const lesson = (id: string, over: Partial<Lesson> = {}): Lesson => ({ id, title: id, status: 'ready', createdAt: 1, updatedAt: 1,
  videoId: 'v' + id, videoFileName: '', rangeStartSec: 0, rangeEndSec: 1, coverImage: null, speakerNames: {}, locale: 'en-US',
  subtitleCover: DEFAULT_COVER, ...over });

describe('buildRolePlaySteps', () => {
  it('gộp các câu liền nhau của vai kia, mỗi câu của bé một bước', () => {
    expect(buildRolePlaySteps(ss('AABABB'), 'B')).toEqual([
      { kind: 'play', sentenceIds: ['A1', 'A2'] }, { kind: 'speak', sentenceId: 'B3' },
      { kind: 'play', sentenceIds: ['A4'] }, { kind: 'speak', sentenceId: 'B5' }, { kind: 'speak', sentenceId: 'B6' },
    ]);
  });
  it('bé là A và câu đầu là của A → bắt đầu bằng lượt nói', () => {
    expect(buildRolePlaySteps(ss('ABA'), 'A')[0]).toEqual({ kind: 'speak', sentenceId: 'A1' });
  });
});

describe('visibleLessons', () => {
  it('chỉ bài đã lưu và có video, mới nhất trước', () => {
    const ls = [lesson('old', { createdAt: 1 }), lesson('draft', { status: 'draft' }), lesson('novid', { videoId: null }),
      lesson('gone'), lesson('new', { createdAt: 9 })];
    expect(visibleLessons(ls, new Set(['vold', 'vdraft', 'vnew'])).map((l) => l.id)).toEqual(['new', 'old']);
  });
});

describe('lessonProgressForKid', () => {
  it('tỷ lệ câu đã đạt trong Phần 1', () => {
    const a = (sentenceId: string, score: number): Attempt => ({ id: sentenceId + score, lessonId: 'L', sentenceId, sentenceText: '',
      locale: 'en-US', mode: 'practice', createdAt: 1, durationSec: 1, recordingId: null, status: 'scored',
      components: { accuracy: score, completeness: score, fluency: score, prosody: score }, words: [], raw: null });
    expect(lessonProgressForKid(ss('ABAB'), [a('A1', 90), a('B2', 40), a('A3', 75)], PRESETS.beginner)).toBe(0.5);
    expect(lessonProgressForKid([], [], PRESETS.beginner)).toBe(0);
  });
});
