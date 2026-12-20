import type { Attempt, Lesson, Mode, ScoreFormula, Sentence } from '../db/schema';
import { addAttempt } from '../db/db';
import { getSpeechService, SpeechError } from '../azure/speechService';
import { bestScore, isPassed } from '../scoring/formula';
import type { RecordOutcome } from '../audio/recorder';

/**
 * Chấm và lưu ngay một lần nói. Lỗi dịch vụ → lưu dạng 'pending' kèm âm thanh để chấm sau.
 * Azure không nghe ra tiếng nói → ném SpeechError('no-speech'), không lưu gì.
 */
/** Chấm quá lâu (vd. mạng treo lúc nạp bộ nghe) thì thôi, lưu để chấm sau, bé không bị kẹt ở "Đang chấm…". */
export const ASSESS_TIMEOUT_MS = 60_000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new SpeechError('unknown', 'chấm quá lâu')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

export async function scoreAndSave(p: {
  lesson: Lesson; sentence: Sentence; mode: Mode; rec: Extract<RecordOutcome, { kind: 'ok' }>; timeoutMs?: number;
}): Promise<Attempt> {
  const { lesson, sentence, mode, rec, timeoutMs = ASSESS_TIMEOUT_MS } = p;
  const base: Attempt = {
    id: crypto.randomUUID(), lessonId: lesson.id, sentenceId: sentence.id, sentenceText: sentence.text,
    locale: lesson.locale, mode, createdAt: Date.now(), durationSec: rec.durationSec,
    recordingId: crypto.randomUUID(), status: 'pending', components: null, words: [], raw: null,
  };
  try {
    const r = await withTimeout(getSpeechService().assess(rec.wav, sentence.text, lesson.locale), timeoutMs);
    const a: Attempt = { ...base, status: 'scored', components: r.components, words: r.words, raw: r.raw };
    await addAttempt(a, rec.opus, null);
    return a;
  } catch (e) {
    if (e instanceof SpeechError && e.kind === 'no-speech') throw e;
    await addAttempt(base, rec.opus, rec.wav);
    return base;
  }
}

export function sentenceStatus(attempts: Attempt[], f: ScoreFormula): 'passed' | 'tried' | 'untried' {
  if (attempts.length === 0) return 'untried';
  const best = bestScore(attempts, f);
  return best !== null && isPassed(best, f) ? 'passed' : 'tried';
}

/** Id các câu chưa đạt (đã thử hoặc chưa thử), theo thứ tự. */
export function reviewQueue(sentences: Sentence[], attempts: Attempt[], f: ScoreFormula): string[] {
  return [...sentences].sort((a, b) => a.order - b.order)
    .filter((s) => sentenceStatus(attempts.filter((a) => a.sentenceId === s.id), f) !== 'passed')
    .map((s) => s.id);
}
