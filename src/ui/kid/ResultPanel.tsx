import type { Attempt, ScoreFormula, Sentence, WordTiming } from '../../db/schema';
import { computeScore, isPassed, starsFor } from '../../scoring/formula';
import { Stars } from '../common/Stars';
import { WordResult } from '../common/WordResult';

const PRAISE = ['Cố lên nào!', 'Khá rồi đó!', 'Tốt lắm!', 'Giỏi quá!', 'Tuyệt vời!'];

export function ResultPanel({ attempt, sentence, formula, onPlayWord }: {
  attempt: Attempt; sentence: Sentence; formula: ScoreFormula; onPlayWord?: (t: WordTiming) => void;
}) {
  if (attempt.status === 'pending' || !attempt.components) {
    return (
      <div className="result stack">
        <p className="big-text">{sentence.text}</p>
        <p className="kid-msg">⏳ Chưa chấm được, sẽ chấm sau</p>
      </div>
    );
  }
  const score = computeScore(attempt.components, formula);
  const stars = starsFor(score, formula.passThreshold);
  const passed = isPassed(score, formula);
  return (
    <div className="result stack">
      <WordResult text={sentence.text} timings={sentence.words} scored={attempt.words} onPlayWord={onPlayWord} />
      <div className="row center">
        <Stars count={stars} />
        {passed && <span className="passed-mark" aria-label="Đạt">✔</span>}
      </div>
      <p className="kid-msg">{PRAISE[stars - 1]}</p>
    </div>
  );
}
