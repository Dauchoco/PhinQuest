import type { AssessmentResult } from '../azure/speechService';
import { SpeechError } from '../azure/speechService';
import type { WordScore } from '../db/schema';

export interface TokenProb { text: string; prob: number }

/** Dưới mức này coi như bé không nói từ đó. */
export const OMISSION_BELOW = 25;
/** Dưới mức này là nói chưa đúng. */
export const MISPRONOUNCED_BELOW = 60;
/** Mỗi chỗ ngập ngừng dài trừ chừng này điểm trôi chảy. */
export const PAUSE_PENALTY = 15;

const PUNCT_ONLY = /^[\s\p{P}\p{S}]*$/u;

/** Xác suất (0..1) → điểm 0..100: 1 → 100, 0,1 → 60, 0,01 → 20. */
export function probToScore(p: number): number {
  if (!(p > 0)) return 0;
  return Math.round(100 * Math.min(1, Math.max(0, 1 + Math.log10(p) / 2.5)));
}

/**
 * Điểm từ kết quả "ép theo câu mẫu": tokens là các mảnh của " " + câu mẫu, theo đúng thứ tự,
 * mỗi mảnh kèm xác suất mô hình gán cho nó khi nghe tiếng bé. Mỗi từ (tách theo dấu cách) của câu mẫu
 * được một điểm, để khớp với cách tô màu từng từ trên màn hình.
 */
export function scoreFromTokenProbs(reference: string, tokens: TokenProb[], longPauses: number): AssessmentResult {
  const refWords = reference.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || refWords.length === 0) throw new SpeechError('no-speech');

  // Vị trí ký tự bắt đầu của từng từ trong " " + câu mẫu
  const starts: number[] = [];
  let pos = 0;
  for (const w of refWords) { pos += 1; starts.push(pos); pos += w.length; }
  const wordAt = (charPos: number) => {
    let k = 0;
    while (k + 1 < starts.length && starts[k + 1] <= charPos) k++;
    return k;
  };

  const logSums = refWords.map(() => 0);
  const counts = refWords.map(() => 0);
  let cursor = 0;
  for (const t of tokens) {
    const firstChar = cursor + (t.text.length - t.text.trimStart().length);
    cursor += t.text.length;
    if (PUNCT_ONLY.test(t.text)) continue;
    const k = wordAt(firstChar);
    logSums[k] += Math.log(Math.max(t.prob, 1e-12));
    counts[k]++;
  }

  const words: WordScore[] = refWords.map((w, i) => {
    const clean = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu, '') || w;
    if (counts[i] === 0) return { word: clean, accuracy: 100, errorType: 'None' };
    const accuracy = probToScore(Math.exp(logSums[i] / counts[i]));
    const errorType = accuracy < OMISSION_BELOW ? 'Omission' : accuracy < MISPRONOUNCED_BELOW ? 'Mispronunciation' : 'None';
    return { word: clean, accuracy, errorType };
  });

  const scored = words.filter((_, i) => counts[i] > 0);
  if (scored.length === 0) throw new SpeechError('no-speech');
  const accuracy = Math.round(scored.reduce((s, w) => s + w.accuracy, 0) / scored.length);
  const completeness = Math.round((100 * scored.filter((w) => w.accuracy >= OMISSION_BELOW).length) / scored.length);
  const fluency = Math.max(0, 100 - PAUSE_PENALTY * longPauses);
  return {
    components: { accuracy, completeness, fluency, prosody: null },
    words,
    raw: { engine: 'local', tokens, longPauses },
  };
}
