import type { Attempt, ScoreComponents, ScoreFormula, WordScore } from '../db/schema';

export const PRESETS: Record<'beginner' | 'advanced', ScoreFormula> = {
  beginner: {
    enabled: { accuracy: true, completeness: true, fluency: false, prosody: false },
    weights: { accuracy: 70, completeness: 30, fluency: 0, prosody: 0 },
    passThreshold: 70,
  },
  advanced: {
    enabled: { accuracy: true, completeness: true, fluency: true, prosody: true },
    weights: { accuracy: 40, completeness: 20, fluency: 20, prosody: 20 },
    passThreshold: 70,
  },
};

const COMPONENTS = ['accuracy', 'completeness', 'fluency', 'prosody'] as const;

/** Trung bình có trọng số của các thành phần đang bật và có điểm. 0..100, làm tròn. */
export function computeScore(c: ScoreComponents, f: ScoreFormula): number {
  let sum = 0;
  let weight = 0;
  for (const k of COMPONENTS) {
    const v = c[k];
    if (!f.enabled[k] || v === null || f.weights[k] <= 0) continue;
    sum += v * f.weights[k];
    weight += f.weights[k];
  }
  return Math.round(weight > 0 ? sum / weight : c.accuracy);
}

export function isPassed(score: number, f: ScoreFormula): boolean {
  return score >= f.passThreshold;
}

export function starsFor(score: number): 1 | 2 | 3 | 4 | 5 {
  if (score < 40) return 1;
  if (score < 55) return 2;
  if (score < 70) return 3;
  if (score < 85) return 4;
  return 5;
}

export function wordColor(w: WordScore): 'green' | 'orange' | 'red' {
  if (w.errorType === 'Omission' || w.errorType === 'Mispronunciation' || w.accuracy < 60) return 'red';
  if (w.accuracy < 80) return 'orange';
  return 'green';
}

/** Điểm cao nhất trong các lượt đã chấm; null nếu chưa có. */
export function bestScore(attempts: Attempt[], f: ScoreFormula): number | null {
  let best: number | null = null;
  for (const a of attempts) {
    if (a.status !== 'scored' || !a.components) continue;
    const s = computeScore(a.components, f);
    if (best === null || s > best) best = s;
  }
  return best;
}
