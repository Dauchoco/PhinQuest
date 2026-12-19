import type { WordScore, WordTiming } from '../../db/schema';
import { alignWords } from '../../lesson/wordAlign';

/** Chữ của câu, mỗi từ tô màu theo điểm. Bấm từ đỏ/cam để nghe riêng từ đó (nếu biết thời gian). */
export function WordResult({ text, timings, scored, onPlayWord }: {
  text: string; timings: WordTiming[] | null; scored: WordScore[]; onPlayWord?: (t: WordTiming) => void;
}) {
  return (
    <p className="word-result">
      {alignWords(text, timings, scored).map((w, i) => {
        const canPlay = !!onPlayWord && !!w.timing && (w.color === 'red' || w.color === 'orange');
        return canPlay
          ? <button key={i} className={`w w-${w.color} playable`} onClick={() => onPlayWord!(w.timing!)} aria-label={`Nghe từ ${w.text}`}>{w.text} 🔈</button>
          : <span key={i} className={`w ${w.color ? `w-${w.color}` : ''}`}>{w.text}</span>;
      })}
    </p>
  );
}
