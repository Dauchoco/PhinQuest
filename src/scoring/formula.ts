import type { Attempt, ScoreComponents, ScoreFormula, WordScore } from '../db/schema';

export const PRESETS: Record<'easy' | 'beginner' | 'advanced', ScoreFormula> = {
  easy: {
    enabled: { accuracy: true, completeness: true, fluency: false, prosody: false },
    weights: { accuracy: 70, completeness: 30, fluency: 0, prosody: 0 },
    passThreshold: 55,
  },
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

/**
 * Sao theo mốc đạt: đạt mốc là 4 sao, đi được nửa đường từ mốc tới 100 là 5 sao.
 * Dưới mốc: dưới 4/7 mốc là 1 sao, dưới 11/14 mốc là 2 sao, còn lại 3 sao. Mốc 70 cho đúng ngưỡng 40/55/70/85.
 */
export function starsFor(score: number, threshold = 70): 1 | 2 | 3 | 4 | 5 {
  if (score >= threshold) return 2 * score >= threshold + 100 ? 5 : 4;
  if (score * 7 < threshold * 4) return 1;
  if (score * 14 < threshold * 11) return 2;
  return 3;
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
