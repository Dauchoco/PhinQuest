import type { RawPhrase } from '../azure/speechService';
import type { Sentence, SpeakerId, WordTiming } from '../db/schema';

const SPEAKER_LETTERS = 'ABCDEFGHIJ';
const SENTENCE_END = /[.?!]["')\]]*$/;

/** Kết quả nhận giọng → danh sách câu, thời gian tuyệt đối trong video (cộng offsetSec). */
export function phrasesToSentences(lessonId: string, phrases: RawPhrase[], offsetSec: number): Sentence[] {
  const seen = new Map<number, SpeakerId>();
  const out: Sentence[] = [];
  let prevSpeaker: SpeakerId | null = null;
  const sec = (ms: number) => offsetSec + ms / 1000;

  const push = (speaker: SpeakerId, text: string, startMs: number, endMs: number, words: WordTiming[] | null) => {
    if (!text.trim()) return;
    out.push({ id: crypto.randomUUID(), lessonId, order: out.length, speaker, startSec: sec(startMs), endSec: sec(endMs), text: text.trim(), words });
  };

  for (const p of phrases) {
    let speaker: SpeakerId;
    if (p.speaker !== null) {
      if (!seen.has(p.speaker)) seen.set(p.speaker, SPEAKER_LETTERS[Math.min(seen.size, SPEAKER_LETTERS.length - 1)]);
      speaker = seen.get(p.speaker)!;
    } else {
      speaker = prevSpeaker === 'A' ? 'B' : 'A';
    }
    prevSpeaker = speaker;

    const tokens = p.text.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    if (tokens.length !== p.words.length) {
      push(speaker, p.text, p.startMs, p.endMs,
        p.words.map((w) => ({ text: w.text, startSec: sec(w.startMs), endSec: sec(w.endMs) })));
      continue;
    }
    let cur: { token: string; startMs: number; endMs: number }[] = [];
    const flush = () => {
      if (!cur.length) return;
      push(speaker, cur.map((c) => c.token).join(' '), cur[0].startMs, cur[cur.length - 1].endMs,
        cur.map((c) => ({ text: c.token, startSec: sec(c.startMs), endSec: sec(c.endMs) })));
      cur = [];
    };
    tokens.forEach((token, i) => {
      cur.push({ token, startMs: p.words[i].startMs, endMs: p.words[i].endMs });
      if (SENTENCE_END.test(token)) flush();
    });
    flush();
  }
  return out;
}
