import { describe, expect, it } from 'vitest';
import type { Attempt, Lesson, Sentence } from '../../src/db/schema';
import { PRESETS, computeScore } from '../../src/scoring/formula';
import { componentSeries, dailySeries, lessonTable, quickSummary, rangeBounds, summarize, troubleWords } from '../../src/scoring/stats';
import { DEFAULT_COVER } from '../../src/lesson/cover';

const WED = new Date(2026, 11, 16, 15, 0).getTime(); // thứ Tư 16/12/2026 15:00
const MIN = 60_000;

let n = 0;
function att(p: Partial<Attempt>): Attempt {
  n++;
  return {
    id: 'a' + n, lessonId: 'L', sentenceId: 's1', sentenceText: 'Hi', locale: 'en-US', mode: 'practice',
    createdAt: WED - 60 * MIN, durationSec: 3, recordingId: null, status: 'scored',
    components: { accuracy: 80, completeness: 100, fluency: 50, prosody: 40 }, words: [], raw: null, ...p,
  };
}
const sentence = (id: string, lessonId = 'L'): Sentence => ({ id, lessonId, order: 0, speaker: 'A', startSec: 0, endSec: 1, text: 'Hi', words: null });
const lesson = (id: string): Lesson => ({ id, title: 'Bài ' + id, status: 'ready', createdAt: 1, updatedAt: 1, videoId: 'v', videoFileName: '',
  rangeStartSec: 0, rangeEndSec: 1, coverImage: null, speakerNames: { A: 'A', B: 'B' }, locale: 'en-US', subtitleCover: DEFAULT_COVER });

describe('rangeBounds', () => {
  it('tuần bắt đầu thứ Hai 00:00; kỳ trước là tuần trước', () => {
    const b = rangeBounds('week', WED);
    expect(b.start).toBe(new Date(2026, 11, 14, 0, 0).getTime());
    expect(b.prevStart).toBe(new Date(2026, 11, 7, 0, 0).getTime());
  });
  it('tháng bắt đầu ngày 1; "tất cả" không có kỳ trước', () => {
    expect(rangeBounds('month', WED)).toEqual({ start: new Date(2026, 11, 1).getTime(), prevStart: new Date(2026, 10, 1).getTime() });
    expect(rangeBounds('all', WED)).toEqual({ start: 0, prevStart: null });
  });
});

describe('summarize', () => {
  it('đếm buổi: các lượt cách nhau ≤ 30 phút là một buổi', () => {
    const t0 = WED - 4 * 60 * MIN;
    const list = [att({ createdAt: t0 }), att({ createdAt: t0 + 5 * MIN }), att({ createdAt: t0 + 10 * MIN }), att({ createdAt: t0 + 130 * MIN })];
    const s = summarize(list, PRESETS.beginner, 'week', WED);
    expect(s.sessions).toBe(2);
    expect(s.practiceSec).toBe(10 * 60 + 3 + 3);
  });
  it('đổi công thức thì điểm TB tính lại theo computeScore', () => {
    const list = [att({}), att({ components: { accuracy: 60, completeness: 90, fluency: 70, prosody: null } })];
    const avg = (f: typeof PRESETS.beginner) => Math.round(list.reduce((t, a) => t + computeScore(a.components!, f), 0) / list.length);
    expect(summarize(list, PRESETS.beginner, 'week', WED).avg).toBe(avg(PRESETS.beginner));
    expect(summarize(list, PRESETS.advanced, 'week', WED).avg).toBe(avg(PRESETS.advanced));
    expect(avg(PRESETS.beginner)).not.toBe(avg(PRESETS.advanced));
  });
  it('lượt "chờ chấm" không vào điểm TB; kỳ trước tính riêng', () => {
    const list = [
      att({ components: { accuracy: 100, completeness: 100, fluency: 100, prosody: 100 } }),
      att({ status: 'pending', components: null }),
      att({ createdAt: new Date(2026, 11, 9).getTime(), components: { accuracy: 50, completeness: 50, fluency: 50, prosody: 50 } }),
    ];
    const s = summarize(list, PRESETS.beginner, 'week', WED);
    expect(s.avg).toBe(100);
    expect(s.prevAvg).toBe(50);
  });
  it('số câu đạt = số câu khác nhau có lượt luyện từng câu tốt nhất ≥ mốc', () => {
    const list = [
      att({ sentenceId: 's1', components: { accuracy: 50, completeness: 50, fluency: 0, prosody: null } }),
      att({ sentenceId: 's1', components: { accuracy: 90, completeness: 90, fluency: 0, prosody: null } }),
      att({ sentenceId: 's2', components: { accuracy: 50, completeness: 50, fluency: 0, prosody: null } }),
    ];
    expect(summarize(list, PRESETS.beginner, 'week', WED).passedSentences).toBe(1);
  });
  it('không có lượt nào → avg null', () => {
    expect(summarize([], PRESETS.beginner, 'week', WED)).toEqual({ avg: null, prevAvg: null, sessions: 0, practiceSec: 0, passedSentences: 0 });
  });
});

describe('dailySeries / componentSeries', () => {
  it('tuần: một dòng mỗi ngày từ thứ Hai đến hôm nay, tách Phần 1 và Phần 2', () => {
    const list = [att({}), att({ mode: 'roleplay', components: { accuracy: 60, completeness: 100, fluency: 0, prosody: null } }),
      att({ createdAt: new Date(2026, 11, 14, 9).getTime() })];
    const d = dailySeries(list, PRESETS.beginner, 'week', WED);
    expect(d.map((x) => x.day)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(d[0].practice).toBe(86);
    expect(d[1]).toEqual({ day: '2026-12-15', practice: null, roleplay: null });
    expect(d[2]).toEqual({ day: '2026-12-16', practice: 86, roleplay: 72 });
  });
  it('thành phần: trung bình từng thành phần, bỏ qua ngữ điệu null', () => {
    const list = [att({}), att({ components: { accuracy: 60, completeness: 80, fluency: 30, prosody: null } })];
    const c = componentSeries(list, 'week', WED);
    expect(c[2]).toEqual({ day: '2026-12-16', accuracy: 70, completeness: 90, fluency: 40, prosody: 40 });
  });
});

describe('troubleWords', () => {
  it('gộp chữ hoa/thường và dấu câu; loại từ nói ít hơn minTotal', () => {
    const list = [
      att({ words: [{ word: 'Favorite,', accuracy: 40, errorType: 'Mispronunciation' }, { word: 'dog', accuracy: 30, errorType: 'Mispronunciation' }] }),
      att({ words: [{ word: 'favorite', accuracy: 90, errorType: 'None' }, { word: 'cat', accuracy: 95, errorType: 'None' }] }),
      att({ words: [{ word: 'cat', accuracy: 95, errorType: 'None' }] }),
    ];
    expect(troubleWords(list)).toEqual([{ word: 'favorite', wrong: 1, total: 2 }]);
    expect(troubleWords(list, 1).map((w) => w.word)).toEqual(['dog', 'favorite']);
  });
});

describe('lessonTable', () => {
  it('lượt của câu đã xoá vẫn vào điểm TB của bài, không vào số câu đạt', () => {
    const list = [
      att({ sentenceId: 's1', createdAt: WED - 10 * MIN, components: { accuracy: 90, completeness: 90, fluency: 0, prosody: null } }),
      att({ sentenceId: 'gone', createdAt: WED - 5 * MIN, components: { accuracy: 50, completeness: 50, fluency: 0, prosody: null } }),
    ];
    const rows = lessonTable([lesson('L'), lesson('M')], new Map([['L', [sentence('s1'), sentence('s2')]], ['M', []]]), list, PRESETS.beginner);
    expect(rows[0]).toEqual({ lessonId: 'L', title: 'Bài L', passed: 1, total: 2, avg: 70, lastAt: WED - 5 * MIN });
    expect(rows[1]).toEqual({ lessonId: 'M', title: 'Bài M', passed: 0, total: 0, avg: null, lastAt: null });
  });
});

describe('quickSummary', () => {
  const s1 = sentence('s1'); const s2 = sentence('s2'); const s3 = sentence('s3');
  const sc = (accuracy: number) => ({ accuracy, completeness: 100, fluency: 100, prosody: 100 });
  const red = (word: string) => ({ word, errorType: 'Mispronunciation' as const, accuracy: 30 });

  it('khoảng trống: chưa có gì', () => {
    const q = quickSummary([att({ createdAt: WED - 20 * 86_400_000 })], [s1], PRESETS.beginner, 'week', WED);
    expect(q).toEqual({ tries: 0, sessions: 0, passedSentences: 0, hardest: null, words: [], latest: null });
  });

  it('đếm lượt (cả chờ chấm), buổi, câu đạt; lượt gần nhất', () => {
    const list = [
      att({ sentenceId: 's1', components: sc(90), createdAt: WED - 50 * MIN }),
      att({ sentenceId: 's2', status: 'pending', components: null, createdAt: WED - 10 * MIN }),
    ];
    const q = quickSummary(list, [s1, s2], PRESETS.beginner, 'week', WED);
    const sum = summarize(list, PRESETS.beginner, 'week', WED);
    expect(q.tries).toBe(2);
    expect(q.sessions).toBe(sum.sessions);
    expect(q.passedSentences).toBe(sum.passedSentences);
    expect(q.latest?.id).toBe(list[1].id);
  });

  it('câu khó nhất: ≥ 2 lượt đã chấm, điểm tốt nhất thấp nhất; bỏ lượt chờ chấm và câu đã xoá', () => {
    const kidRec = att({ sentenceId: 's2', components: sc(40), recordingId: 'r2', createdAt: WED - 40 * MIN });
    const list = [
      att({ sentenceId: 's1', components: sc(60) }), att({ sentenceId: 's1', components: sc(65) }),
      att({ sentenceId: 's2', components: sc(50), recordingId: 'r1', createdAt: WED - 50 * MIN }), kidRec,
      att({ sentenceId: 's2', components: sc(45), recordingId: null, createdAt: WED - 30 * MIN }),
      att({ sentenceId: 's3', components: sc(10) }), // chỉ 1 lượt
      att({ sentenceId: 's3', status: 'pending', components: null }),
      att({ sentenceId: 'gone', components: sc(5) }), att({ sentenceId: 'gone', components: sc(5) }),
    ];
    const q = quickSummary(list, [s1, s2, s3], PRESETS.beginner, 'week', WED);
    const best = computeScore(sc(50), PRESETS.beginner);
    expect(q.hardest).toEqual({ sentence: s2, best, tries: 3, kid: kidRec });
  });

  it('câu khó nhất chỉ lấy câu chưa đạt mốc', () => {
    const list = [
      att({ sentenceId: 's1', components: sc(90) }), att({ sentenceId: 's1', components: sc(95) }),
      att({ sentenceId: 's2', components: sc(98) }), att({ sentenceId: 's2', components: sc(98) }),
    ];
    expect(quickSummary(list, [s1, s2], PRESETS.beginner, 'week', WED).hardest).toBeNull();
    const low = [...list, att({ sentenceId: 's3', components: sc(30) }), att({ sentenceId: 's3', components: sc(40) })];
    expect(quickSummary(low, [s1, s2, s3], PRESETS.beginner, 'week', WED).hardest?.sentence.id).toBe('s3');
  });

  it('hoà điểm thì câu nhiều lượt hơn khó hơn', () => {
    const list = [
      att({ sentenceId: 's1', components: sc(50) }), att({ sentenceId: 's1', components: sc(50) }),
      att({ sentenceId: 's2', components: sc(50) }), att({ sentenceId: 's2', components: sc(50) }), att({ sentenceId: 's2', components: sc(50) }),
    ];
    expect(quickSummary(list, [s1, s2], PRESETS.beginner, 'week', WED).hardest?.sentence.id).toBe('s2');
  });

  it('từ hay sai: tối đa 3 từ, chỉ trong khoảng', () => {
    const w = [red('dog'), red('cat'), red('pet'), red('max')];
    const list = [att({ words: w }), att({ words: w }), att({ words: [red('old'), red('old')], createdAt: WED - 20 * 86_400_000 })];
    const q = quickSummary(list, [s1], PRESETS.beginner, 'week', WED);
    expect(q.words).toHaveLength(3);
    expect(q.words).not.toContain('old');
  });
});
