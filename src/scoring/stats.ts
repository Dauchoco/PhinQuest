import type { Attempt, Component, Lesson, ScoreFormula, Sentence } from '../db/schema';
import { computeScore, isPassed, wordColor } from './formula';

export type RangeKey = 'week' | 'month' | 'all';

const SESSION_GAP_MS = 30 * 60_000;

/** Đầu khoảng (giờ máy). Tuần bắt đầu thứ Hai 00:00. */
export function rangeBounds(key: RangeKey, now: number): { start: number; prevStart: number | null } {
  const d = new Date(now);
  if (key === 'week') {
    const back = (d.getDay() + 6) % 7; // thứ Hai = 0
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
    const prev = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7);
    return { start: start.getTime(), prevStart: prev.getTime() };
  }
  if (key === 'month') {
    return { start: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), prevStart: new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime() };
  }
  return { start: 0, prevStart: null };
}

const scored = (a: Attempt): a is Attempt & { components: NonNullable<Attempt['components']> } =>
  a.status === 'scored' && a.components !== null;

function mean(xs: number[]): number | null {
  return xs.length ? Math.round(xs.reduce((t, x) => t + x, 0) / xs.length) : null;
}

const inWindow = (a: Attempt, from: number, to: number) => a.createdAt >= from && a.createdAt <= to;

/** Số câu khác nhau có lượt luyện từng câu tốt nhất ≥ mốc đạt. */
function passedSentenceIds(attempts: Attempt[], f: ScoreFormula): Set<string> {
  const ids = new Set<string>();
  for (const a of attempts) if (a.mode === 'practice' && scored(a) && isPassed(computeScore(a.components, f), f)) ids.add(a.sentenceId);
  return ids;
}

export interface Summary { avg: number | null; prevAvg: number | null; sessions: number; practiceSec: number; passedSentences: number }

export function summarize(attempts: Attempt[], f: ScoreFormula, key: RangeKey, now: number): Summary {
  const { start, prevStart } = rangeBounds(key, now);
  const cur = attempts.filter((a) => inWindow(a, start, now)).sort((a, b) => a.createdAt - b.createdAt);
  const prev = prevStart === null ? [] : attempts.filter((a) => a.createdAt >= prevStart && a.createdAt < start);

  let sessions = 0;
  let practiceSec = 0;
  let first: Attempt | null = null;
  let last: Attempt | null = null;
  const close = () => { if (first && last) practiceSec += (last.createdAt - first.createdAt) / 1000 + last.durationSec; };
  for (const a of cur) {
    if (!last || a.createdAt - last.createdAt > SESSION_GAP_MS) { close(); sessions++; first = a; }
    last = a;
  }
  close();

  return {
    avg: mean(cur.filter(scored).map((a) => computeScore(a.components, f))),
    prevAvg: mean(prev.filter(scored).map((a) => computeScore(a.components, f))),
    sessions,
    practiceSec: Math.round(practiceSec),
    passedSentences: passedSentenceIds(cur, f).size,
  };
}

function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Các ngày (giờ máy) từ đầu khoảng đến hôm nay. "Tất cả" bắt đầu từ lượt đầu tiên. */
function daysOf(attempts: Attempt[], key: RangeKey, now: number): string[] {
  let { start } = rangeBounds(key, now);
  if (key === 'all') {
    if (attempts.length === 0) return [];
    start = Math.min(...attempts.map((a) => a.createdAt));
  }
  const out: string[] = [];
  const s = new Date(start);
  for (let d = new Date(s.getFullYear(), s.getMonth(), s.getDate()); d.getTime() <= now; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    out.push(dayKey(d.getTime()));
    if (out.length > 3660) break;
  }
  return out;
}

function groupByDay(attempts: Attempt[], key: RangeKey, now: number) {
  const { start } = rangeBounds(key, now);
  const inRange = attempts.filter((a) => inWindow(a, start, now));
  const days = daysOf(inRange, key, now);
  const by = new Map<string, Attempt[]>(days.map((d) => [d, []]));
  for (const a of inRange) by.get(dayKey(a.createdAt))?.push(a);
  return { days, by };
}

export function dailySeries(attempts: Attempt[], f: ScoreFormula, key: RangeKey, now: number) {
  const { days, by } = groupByDay(attempts.filter(scored), key, now);
  return days.map((day) => {
    const list = by.get(day)!.filter(scored);
    const of = (m: Attempt['mode']) => mean(list.filter((a) => a.mode === m).map((a) => computeScore(a.components, f)));
    return { day, practice: of('practice'), roleplay: of('roleplay') };
  });
}

export function componentSeries(attempts: Attempt[], key: RangeKey, now: number) {
  const { days, by } = groupByDay(attempts.filter(scored), key, now);
  return days.map((day) => {
    const list = by.get(day)!.filter(scored);
    const of = (c: Component) => mean(list.map((a) => a.components[c]).filter((v): v is number => v !== null));
    return { day, accuracy: of('accuracy'), completeness: of('completeness'), fluency: of('fluency'), prosody: of('prosody') };
  });
}

export function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '');
}

/** Từ bé hay nói sai (màu đỏ). Bỏ từ bé nói thừa (Insertion) vì không có trong câu mẫu. */
export function troubleWords(attempts: Attempt[], minTotal = 2): { word: string; wrong: number; total: number }[] {
  const m = new Map<string, { wrong: number; total: number }>();
  for (const a of attempts) {
    if (!scored(a)) continue;
    for (const w of a.words) {
      if (w.errorType === 'Insertion') continue;
      const k = normalizeWord(w.word);
      if (!k) continue;
      const e = m.get(k) ?? { wrong: 0, total: 0 };
      e.total++;
      if (wordColor(w) === 'red') e.wrong++;
      m.set(k, e);
    }
  }
  return [...m.entries()]
    .filter(([, e]) => e.wrong > 0 && e.total >= minTotal)
    .map(([word, e]) => ({ word, ...e }))
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.total - a.wrong / a.total || a.word.localeCompare(b.word));
}

export function lessonTable(lessons: Lesson[], sentencesByLesson: Map<string, Sentence[]>, attempts: Attempt[], f: ScoreFormula) {
  return lessons.map((l) => {
    const mine = attempts.filter((a) => a.lessonId === l.id);
    const sentences = sentencesByLesson.get(l.id) ?? [];
    const passedIds = passedSentenceIds(mine, f);
    return {
      lessonId: l.id, title: l.title,
      passed: sentences.filter((s) => passedIds.has(s.id)).length,
      total: sentences.length,
      avg: mean(mine.filter(scored).map((a) => computeScore(a.components, f))),
      lastAt: mine.length ? Math.max(...mine.map((a) => a.createdAt)) : null,
    };
  });
}


export interface QuickSummary {
  tries: number;
  sessions: number;
  passedSentences: number;
  hardest: { sentence: Sentence; best: number; tries: number; kid: Attempt | null } | null;
  words: string[];
  latest: Attempt | null;
}

/**
 * Tóm tắt ngắn cho mẹ trong một khoảng thời gian. `sentences`: mọi câu còn trong các bài.
 * Câu khó nhất: câu chưa đạt mốc, có ≥ 2 lượt đã chấm, điểm tốt nhất thấp nhất.
 */
export function quickSummary(attempts: Attempt[], sentences: Sentence[], f: ScoreFormula, key: RangeKey, now: number): QuickSummary {
  const { start } = rangeBounds(key, now);
  const cur = attempts.filter((a) => inWindow(a, start, now)).sort((a, b) => a.createdAt - b.createdAt);
  const sum = summarize(attempts, f, key, now);
  const byId = new Map(sentences.map((s) => [s.id, s]));

  let hardest: QuickSummary['hardest'] = null;
  const groups = new Map<string, Attempt[]>();
  for (const a of cur) if (byId.has(a.sentenceId)) groups.set(a.sentenceId, [...(groups.get(a.sentenceId) ?? []), a]);
  for (const [id, list] of groups) {
    const done = list.filter(scored);
    if (done.length < 2) continue;
    const best = Math.max(...done.map((a) => computeScore(a.components, f)));
    if (isPassed(best, f)) continue; // câu đã đạt thì không còn là câu khó
    if (hardest && (best > hardest.best || (best === hardest.best && done.length <= hardest.tries))) continue;
    const kid = [...list].reverse().find((a) => a.recordingId) ?? null;
    hardest = { sentence: byId.get(id)!, best, tries: done.length, kid };
  }

  return {
    tries: cur.length,
    sessions: sum.sessions,
    passedSentences: sum.passedSentences,
    hardest,
    words: troubleWords(cur).slice(0, 3).map((w) => w.word),
    latest: cur.length ? cur[cur.length - 1] : null,
  };
}
