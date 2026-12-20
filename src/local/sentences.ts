import type { WordTiming } from '../db/schema';

export interface WhisperChunk { text: string; timestamp: [number, number | null] }
export interface LocalSentence { text: string; startSec: number; endSec: number; words: WordTiming[] }

const SENTENCE_END = /[.?!]["'”’)\]]*$/;
const NON_SPEECH = /^[[(].*[\])]$/; // [MUSIC], (laughs)

/** Ghép các từ Whisper trả về (có thời gian) thành câu, theo dấu kết thúc câu. */
export function chunksToSentences(chunks: WhisperChunk[], durationSec: number): LocalSentence[] {
  const words: WordTiming[] = [];
  const clean = chunks.map((ch) => ({ text: ch.text.trim(), start: ch.timestamp[0], end: ch.timestamp[1] }))
    .filter((w) => w.text && !NON_SPEECH.test(w.text));
  clean.forEach((w, i) => {
    const end = w.end ?? clean[i + 1]?.start ?? durationSec;
    words.push({ text: w.text, startSec: w.start, endSec: Math.max(end, w.start) });
  });
  const out: LocalSentence[] = [];
  let cur: WordTiming[] = [];
  const flush = () => {
    if (!cur.length) return;
    out.push({ text: cur.map((w) => w.text).join(' '), startSec: cur[0].startSec, endSec: cur[cur.length - 1].endSec, words: cur });
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    if (SENTENCE_END.test(w.text)) flush();
  }
  flush();
  return out;
}
