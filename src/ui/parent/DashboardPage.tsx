import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Attempt, Lesson, Sentence } from '../../db/schema';
import {
  deleteLesson, deleteRecordings, deleteRecordingsOlderThan, getRecording, getVideo, listAttempts, listLessons, listSentences,
} from '../../db/db';
import { bestScore, computeScore, PRESETS, wordColor } from '../../scoring/formula';
import {
  componentSeries, dailySeries, lessonTable, normalizeWord, quickSummary, summarize, troubleWords, type RangeKey,
} from '../../scoring/stats';
import { playClip } from '../../audio/playClip';
import { useSettings } from '../settingsContext';
import { shortDay } from './chartFormat';
// Thư viện biểu đồ khá nặng: chỉ tải khi mẹ mở trang Thống kê (bé không phải tải).
const DailyChart = lazy(() => import('./dashboardCharts').then((m) => ({ default: m.DailyChart })));
const ComponentMini = lazy(() => import('./dashboardCharts').then((m) => ({ default: m.ComponentMini })));
const chartWait = <div className="chart-wait" aria-hidden />;
import { COMPONENT_LABELS } from './ScoringSettingsPage';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'week', label: 'Tuần này' }, { key: 'month', label: 'Tháng này' }, { key: 'all', label: 'Tất cả' },
];

interface Data { lessons: Lesson[]; sentences: Map<string, Sentence[]>; attempts: Attempt[] }

function fmtDuration(sec: number) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} phút`;
  return `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}
const fmtDate = (t: number) => new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }) +
  ' ' + new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

export function DashboardPage() {
  const { settings } = useSettings();
  const f = settings?.formula ?? PRESETS.beginner;
  const [range, setRange] = useState<RangeKey>('week');
  const [data, setData] = useState<Data | null>(null);
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [usedMb, setUsedMb] = useState<number | null>(null);
  const [days, setDays] = useState('30');
  const [notice, setNotice] = useState('');
  const [showTable, setShowTable] = useState(false);
  const now = useMemo(() => Date.now(), [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    const lessons = (await listLessons()).sort((a, b) => b.createdAt - a.createdAt);
    const sentences = new Map<string, Sentence[]>();
    for (const l of lessons) sentences.set(l.id, await listSentences(l.id));
    setData({ lessons, sentences, attempts: await listAttempts() });
    const est = await navigator.storage?.estimate?.().catch(() => undefined);
    setUsedMb(est?.usage !== undefined ? Math.round(est.usage / 1e6) : null);
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (!data) return null;

  const summary = summarize(data.attempts, f, range, now);
  const daily = dailySeries(data.attempts, f, range, now);
  const comps = componentSeries(data.attempts, range, now);
  const words = troubleWords(data.attempts).slice(0, 15);
  const table = lessonTable(data.lessons, data.sentences, data.attempts, f);
  const delta = summary.avg !== null && summary.prevAvg !== null ? summary.avg - summary.prevAvg : null;
  const hasAny = data.attempts.length > 0;
  const quick = quickSummary(data.attempts, [...data.sentences.values()].flat(), f, range, now);

  const playNativeWord = async (word: string) => {
    for (const l of data.lessons) {
      if (!l.videoId) continue;
      const hit = data.sentences.get(l.id)?.flatMap((s) => s.words ?? []).find((w) => normalizeWord(w.text) === word);
      if (!hit) continue;
      const v = await getVideo(l.videoId);
      if (v) { await playClip(v.blob, Math.max(0, hit.startSec - 0.1), hit.endSec + 0.1); return; }
    }
    setNotice(`Chưa tìm được chỗ người bản xứ nói "${word}" trong video (câu có thể đã bị sửa chữ).`);
  };
  const kidWordAttempt = (word: string) => [...data.attempts].reverse().find((a) => a.recordingId &&
    a.words.some((w) => normalizeWord(w.word) === word && wordColor(w) === 'red'));
  const playRecording = async (a: Attempt) => {
    const blob = a.recordingId ? await getRecording(a.recordingId) : undefined;
    if (blob) await playClip(blob);
    else setNotice('Bản ghi giọng của lượt này đã bị xoá.');
  };
  const playNativeSentence = async (s: Sentence) => {
    const videoId = data.lessons.find((l) => l.id === s.lessonId)?.videoId;
    const v = videoId ? await getVideo(videoId) : undefined;
    if (v) await playClip(v.blob, s.startSec, s.endSec);
    else setNotice('Bài này đang thiếu video nên chưa phát được giọng mẫu.');
  };

  return (
    <div className="stack dashboard">
      <div className="row">
        <h1 style={{ margin: 0 }}>Thống kê của bé</h1>
        <span className="spacer" />
        <div className="seg" role="group" aria-label="Khoảng thời gian">
          {RANGES.map((r) => (
            <button key={r.key} className={range === r.key ? 'on' : ''} aria-pressed={range === r.key} onClick={() => setRange(r.key)}>{r.label}</button>
          ))}
        </div>
      </div>
      {notice && <div className="banner banner-info" onClick={() => setNotice('')}>{notice}</div>}

      {hasAny && <QuickSummaryCard q={quick} range={range} formula={f} onPlayNative={playNativeSentence} onPlayKid={playRecording}
        hasVideo={(lessonId) => !!data.lessons.find((l) => l.id === lessonId)?.videoId} />}

      {!hasAny && (
        <div className="card">
          <p>Bé chưa luyện bài nào. {data.lessons.length === 0
            ? <>Mẹ bắt đầu bằng cách <Link to="/me/them-bai">thêm bài đầu tiên</Link>.</>
            : <>Khi bé luyện, số liệu sẽ hiện ở đây.</>}</p>
        </div>
      )}

      <div className="tiles">
        <div className="tile">
          <div className="tile-label">Độ chính xác trung bình</div>
          <div className="tile-value">{summary.avg === null ? '—' : `${summary.avg}%`}</div>
          <div className="tile-sub">{delta === null ? (range === 'all' ? 'từ trước đến nay' : 'chưa có kỳ trước để so')
            : delta === 0 ? 'bằng kỳ trước' : `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)} điểm so với kỳ trước`}</div>
        </div>
        <div className="tile"><div className="tile-label">Số buổi luyện</div><div className="tile-value">{summary.sessions}</div>
          <div className="tile-sub">các lượt cách nhau dưới 30 phút tính là một buổi</div></div>
        <div className="tile"><div className="tile-label">Thời gian luyện</div><div className="tile-value">{fmtDuration(summary.practiceSec)}</div></div>
        <div className="tile"><div className="tile-label">Số câu đã đạt</div><div className="tile-value">{summary.passedSentences}</div>
          <div className="tile-sub">ở Phần 1, từ {f.passThreshold}% trở lên</div></div>
      </div>

      <div className="card">
        <div className="row"><h2 style={{ margin: 0 }}>Độ chính xác theo ngày</h2><span className="spacer" />
          <button className="btn-link" onClick={() => setShowTable((v) => !v)}>{showTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}</button></div>
        {daily.length === 0 ? <p className="muted">Chưa có số liệu.</p> : showTable ? (
          <table className="data-table">
            <thead><tr><th>Ngày</th><th>Phần 1</th><th>Phần 2</th></tr></thead>
            <tbody>{daily.map((d) => <tr key={d.day}><td>{shortDay(d.day)}</td><td>{d.practice ?? '—'}</td><td>{d.roleplay ?? '—'}</td></tr>)}</tbody>
          </table>
        ) : <Suspense fallback={chartWait}><DailyChart data={daily} threshold={f.passThreshold} /></Suspense>}
      </div>

      <div className="card">
        <h2>Bé yếu ở mặt nào</h2>
        <div className="mini-grid">
          {(['accuracy', 'completeness', 'fluency', 'prosody'] as const).map((c) => (
            <Suspense key={c} fallback={chartWait}><ComponentMini title={COMPONENT_LABELS[c].name} data={comps} dataKey={c} off={!f.enabled[c]} /></Suspense>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Từ bé hay nói sai</h2>
        {words.length === 0 ? <p className="muted">Chưa có từ nào bé nói sai từ hai lần trở lên.</p> : (
          <table className="data-table">
            <thead><tr><th>Từ</th><th>Sai / số lần nói</th><th></th></tr></thead>
            <tbody>{words.map((w) => {
              const kid = kidWordAttempt(w.word);
              return (
                <tr key={w.word}>
                  <td><b>{w.word}</b></td><td>{w.wrong} / {w.total}</td>
                  <td className="row gap">
                    <button className="btn btn-small" onClick={() => void playNativeWord(w.word)}>🔈 Giọng gốc</button>
                    {kid && <button className="btn btn-small" onClick={() => void playRecording(kid)}>🎤 Giọng bé</button>}
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Từng bài</h2>
        {table.length === 0 ? <p className="muted">Chưa có bài nào.</p> : (
          <table className="data-table">
            <thead><tr><th>Bài</th><th>Câu đạt</th><th>Điểm TB</th><th>Lần gần nhất</th><th></th></tr></thead>
            <tbody>{table.map((r) => {
              const lesson = data.lessons.find((l) => l.id === r.lessonId)!;
              const open = openLesson === r.lessonId;
              return (
                <Fragment key={r.lessonId}>
                  <tr>
                    <td>
                      <button className="btn-link" aria-expanded={open} onClick={() => setOpenLesson(open ? null : r.lessonId)}>{open ? '▾' : '▸'} {r.title}</button>
                      {lesson.status === 'draft' && <span className="badge">nháp</span>}
                      {!lesson.videoId && <span className="badge">thiếu video</span>}
                    </td>
                    <td>{r.passed}/{r.total}</td>
                    <td>{r.avg === null ? '—' : `${r.avg}%`}</td>
                    <td>{r.lastAt ? fmtDate(r.lastAt) : '—'}</td>
                    <td className="row gap">
                      <Link className="btn btn-small" to={`/me/bai/${r.lessonId}`}>Sửa</Link>
                      <button className="btn btn-small btn-danger" onClick={async () => {
                        if (!window.confirm(`Xoá bài "${r.title}"? Video, các câu, kết quả và bản ghi giọng của bé trong bài này sẽ bị xoá hẳn.`)) return;
                        await deleteLesson(r.lessonId);
                        await load();
                      }}>Xoá bài</button>
                    </td>
                  </tr>
                  {open && (
                    <tr><td colSpan={5}>
                      <LessonDetail sentences={data.sentences.get(r.lessonId) ?? []} attempts={data.attempts.filter((a) => a.lessonId === r.lessonId)}
                        formula={f} onPlay={playRecording} onDelete={async (a) => { await deleteRecordings([a.recordingId!]); await load(); }} />
                    </td></tr>
                  )}
                </Fragment>
              );
            })}</tbody>
          </table>
        )}
      </div>

      <div className="card stack">
        <h2>Bản ghi giọng của bé</h2>
        <p className="muted">Bản ghi chỉ nằm trong máy này. Xoá bản ghi không làm mất điểm số.
          {usedMb !== null && <> Trang này đang dùng khoảng <b>{usedMb} MB</b> trên máy.</>}</p>
        <div className="row gap">
          <span>Xoá bản ghi cũ hơn</span>
          <input type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} style={{ width: 70 }} aria-label="Số ngày" />
          <span>ngày</span>
          <button className="btn" onClick={async () => {
            const d = Number(days);
            if (!Number.isFinite(d) || d < 1) { setNotice('Số ngày phải từ 1 trở lên.'); return; }
            const count = await deleteRecordingsOlderThan(d * 86_400_000);
            setNotice(count ? `Đã xoá ${count} bản ghi.` : 'Không có bản ghi nào cũ hơn chừng đó.');
            await load();
          }}>Xoá</button>
        </div>
      </div>
    </div>
  );
}

function LessonDetail({ sentences, attempts, formula, onPlay, onDelete }: {
  sentences: Sentence[]; attempts: Attempt[]; formula: typeof PRESETS.beginner;
  onPlay: (a: Attempt) => void; onDelete: (a: Attempt) => void;
}) {
  const ids = new Set(sentences.map((s) => s.id));
  const orphan = attempts.filter((a) => !ids.has(a.sentenceId));
  const row = (key: string, text: string, list: Attempt[]) => {
    const best = bestScore(list, formula);
    return (
      <div key={key} className="detail-row">
        <div className="row">
          <span className="detail-text">{text}</span><span className="spacer" />
          <span className="small muted">{list.length} lần thử · tốt nhất {best === null ? '—' : `${best}%`}</span>
        </div>
        {list.length > 0 && (
          <div className="row gap small">
            {list.map((a, i) => (
              <span key={a.id} className="attempt-chip" title={a.sentenceText !== text ? `Lúc đó câu là: ${a.sentenceText}` : undefined}>
                {a.mode === 'roleplay' ? '🎭' : ''}#{i + 1}: {a.status === 'pending' || !a.components ? 'chờ chấm' : `${computeScore(a.components, formula)}%`}
                {a.recordingId && <>
                  <button className="btn-icon" aria-label={`Nghe lần ${i + 1}`} onClick={() => onPlay(a)}>▶</button>
                  <button className="btn-icon" aria-label={`Xoá bản ghi lần ${i + 1}`} onClick={() => onDelete(a)}>🗑</button>
                </>}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="lesson-detail">
      {sentences.map((s) => row(s.id, s.text, attempts.filter((a) => a.sentenceId === s.id)))}
      {orphan.length > 0 && row('orphan', 'Câu đã xoá (kết quả cũ vẫn được giữ)', orphan)}
    </div>
  );
}

const RANGE_LEAD: Record<RangeKey, string> = { week: 'Tuần này', month: 'Tháng này', all: 'Từ trước đến nay' };
const RANGE_EMPTY: Record<RangeKey, string> = { week: 'Tuần này con chưa luyện.', month: 'Tháng này con chưa luyện.', all: 'Con chưa luyện bài nào.' };

export function QuickSummaryCard({ q, range, formula, hasVideo, onPlayNative, onPlayKid }: {
  q: ReturnType<typeof quickSummary>; range: RangeKey; formula: typeof PRESETS.beginner; hasVideo: (lessonId: string) => boolean;
  onPlayNative: (s: Sentence) => void; onPlayKid: (a: Attempt) => void;
}) {
  return (
    <div className="card stack quick-summary" data-testid="quick-summary">
      <h2 style={{ margin: 0 }}>Tóm tắt</h2>
      {q.tries === 0 ? <p className="muted">{RANGE_EMPTY[range]}</p> : (
        <>
          <p>{RANGE_LEAD[range]} con luyện <b>{q.sessions} buổi</b>, nói <b>{q.tries} lượt</b>, đạt <b>{q.passedSentences} câu</b>.</p>
          {q.hardest && (
            <div className="row gap">
              <span>Câu khó nhất: “{q.hardest.sentence.text}” <span className="muted">(tốt nhất {q.hardest.best}%, {q.hardest.tries} lượt)</span></span>
              {hasVideo(q.hardest.sentence.lessonId) && <button className="btn btn-small" onClick={() => onPlayNative(q.hardest!.sentence)}>🔈 Giọng mẫu</button>}
              {q.hardest.kid && <button className="btn btn-small" onClick={() => onPlayKid(q.hardest!.kid!)}>🎤 Giọng con</button>}
            </div>
          )}
          {q.words.length > 0 && <p>Từ hay sai: <b>{q.words.join(', ')}</b></p>}
          {q.latest && (
            <div className="row gap">
              <span>Lượt gần nhất: “{q.latest.sentenceText}” — {q.latest.status === 'pending' || !q.latest.components
                ? 'chờ chấm' : `${computeScore(q.latest.components, formula)}%`}</span>
              {q.latest.recordingId && <button className="btn btn-small" onClick={() => onPlayKid(q.latest!)}>▶ Nghe</button>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
