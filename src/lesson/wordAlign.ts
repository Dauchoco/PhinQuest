import type { WordScore, WordTiming } from '../db/schema';
import { wordColor } from '../scoring/formula';

export interface DisplayWord { text: string; color: 'green' | 'orange' | 'red' | null; timing: WordTiming | null }

const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');

/** Ghép điểm từng từ (bỏ từ thừa) vào chữ của câu. Không khớp số từ thì không tô màu. */
export function alignWords(text: string, timings: WordTiming[] | null, scored: WordScore[]): DisplayWord[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const useTimings = timings && timings.length === tokens.length ? timings : null;
  const ref = scored.filter((w) => w.errorType !== 'Insertion');
  const match = ref.length === tokens.length && ref.every((w, i) => norm(w.word) === norm(tokens[i]) || w.errorType === 'Omission' || w.errorType === 'Mispronunciation');
  return tokens.map((t, i) => ({
    text: t,
    color: match ? wordColor(ref[i]) : null,
    timing: useTimings ? useTimings[i] : null,
  }));
}
