import type { Attempt, Lesson, ScoreFormula, Sentence, SpeakerId } from '../db/schema';
import { sentenceStatus } from './practiceSession';

export type RolePlayStep = { kind: 'play'; sentenceIds: string[] } | { kind: 'speak'; sentenceId: string };

/** Các câu liền nhau của vai khác gộp thành một bước 'play'; mỗi câu của bé là một bước 'speak'. */
export function buildRolePlaySteps(sentences: Sentence[], kidSpeaker: SpeakerId): RolePlayStep[] {
  const steps: RolePlayStep[] = [];
  for (const s of [...sentences].sort((a, b) => a.order - b.order)) {
    if (s.speaker === kidSpeaker) { steps.push({ kind: 'speak', sentenceId: s.id }); continue; }
    const last = steps[steps.length - 1];
    if (last?.kind === 'play') last.sentenceIds.push(s.id);
    else steps.push({ kind: 'play', sentenceIds: [s.id] });
  }
  return steps;
}

/** Bài bé thấy được: đã lưu và có video; mới nhất trước. */
export function visibleLessons(lessons: Lesson[], videoIds: Set<string>): Lesson[] {
  return lessons.filter((l) => l.status === 'ready' && l.videoId !== null && videoIds.has(l.videoId))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Tỷ lệ câu đã đạt ở Phần 1 (0..1), chỉ để vẽ thanh tiến độ. */
export function lessonProgressForKid(sentences: Sentence[], attempts: Attempt[], f: ScoreFormula): number {
  if (sentences.length === 0) return 0;
  const practice = attempts.filter((a) => a.mode === 'practice');
  const passed = sentences.filter((s) => sentenceStatus(practice.filter((a) => a.sentenceId === s.id), f) === 'passed').length;
  return passed / sentences.length;
}
