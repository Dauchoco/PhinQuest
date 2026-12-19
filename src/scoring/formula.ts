import type { ScoreFormula } from '../db/schema';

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
