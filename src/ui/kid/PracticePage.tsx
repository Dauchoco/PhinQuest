import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Sentence } from '../../db/schema';
import { useSettings } from '../settingsContext';
import { useLessonData } from './useLessonData';
import { SpeakProblem } from './SpeakProblem';
import { useSpeak } from './useSpeak';
import { SegmentPlayer, type SegmentPlayerHandle } from '../common/SegmentPlayer';
import { MicIndicator } from '../common/MicIndicator';
import { ResultPanel } from './ResultPanel';
import { playKidVoice } from './kidVoice';
import { reviewQueue, sentenceStatus } from '../../lesson/practiceSession';
import { PRESETS } from '../../scoring/formula';

type Stage = 'start' | 'listening' | 'speak' | 'done';

export function PracticePage() {
  const { lessonId = '' } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const formula = settings?.formula ?? PRESETS.beginner;
  const { data, addLocalAttempt } = useLessonData(lessonId);
  const speak = useSpeak(addLocalAttempt);
  const player = useRef<SegmentPlayerHandle>(null);
  const [queue, setQueue] = useState<string[] | null>(null); // null = cả bài
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<Stage>('start');
  const [showText, setShowText] = useState(false);
  const runRef = useRef(0);

  const sentences = data && data !== 'missing' ? data.sentences : [];
  const order: Sentence[] = useMemo(
    () => (queue ? queue.map((id) => sentences.find((s) => s.id === id)).filter((s): s is Sentence => !!s) : sentences),
    [queue, sentences],
  );
  const current = order[index];

  const statusOf = useCallback((id: string) => {
    if (!data || data === 'missing') return 'untried';
    return sentenceStatus(data.attempts.filter((a) => a.sentenceId === id && a.mode === 'practice'), formula);
  }, [data, formula]);

  /** Phát câu rồi bật micro. */
  const playThenSpeak = useCallback(async (s: Sentence) => {
    if (!data || data === 'missing') return;
    const run = ++runRef.current;
    speak.cancel();
    setShowText(false);
    setStage('listening');
    await player.current?.playSegment(s.startSec, s.endSec);
    if (runRef.current !== run) return;
    setShowText(true);
    setStage('speak');
    void speak.start(data.lesson, s, 'practice');
  }, [data, speak]);

  const goTo = useCallback((i: number) => {
    if (i >= order.length) { runRef.current++; speak.cancel(); player.current?.stop(); setStage('done'); return; }
    setIndex(i);
    void playThenSpeak(order[i]);
  }, [order, playThenSpeak, speak]);

  useEffect(() => () => { runRef.current++; }, []);

  if (data === null) return null;
  if (data === 'missing') {
    return (
      <div className="kid page"><div className="card stack center-text">
        <h1>Bài này chưa sẵn sàng</h1><button className="btn btn-primary btn-big" onClick={() => navigate('/')}>Về thư viện</button>
      </div></div>
    );
  }

  const ph = speak.phase;
  const review = data.sentences.filter((s) => statusOf(s.id) !== 'passed');

  return (
    <div className="kid">
      <div className="kid-top">
        <button className="btn" onClick={() => navigate('/')}>← Thư viện</button>
        <h2 className="kid-title">{data.lesson.title}</h2>
        <div className="dots">
          {data.sentences.map((s, i) => (
            <button key={s.id} data-testid={`dot-${i}`} data-status={statusOf(s.id)} aria-label={`Câu ${i + 1}`}
              className={`dot dot-${statusOf(s.id)}${current?.id === s.id && stage !== 'done' ? ' current' : ''}`}
              onClick={() => { setQueue(null); setIndex(i); void playThenSpeak(s); }} />
          ))}
        </div>
      </div>

      <div className="kid-stage">
        <SegmentPlayer ref={player} src={data.videoUrl} cover={data.lesson.subtitleCover} className="kid-video" />

        <div className="kid-panel card">
          {stage === 'start' && (
            <div className="stack center-text">
              <p className="kid-msg">Nghe rồi nói lại từng câu nhé!</p>
              <button className="btn btn-primary btn-huge" onClick={() => goTo(0)}>▶ Bắt đầu</button>
            </div>
          )}

          {stage === 'listening' && <p className="kid-msg center-text">🎧 Nghe nhé…</p>}

          {stage === 'speak' && current && (
            <div className="stack center-text">
              <p className="small muted">Câu {order.indexOf(current) + 1}/{order.length}{queue ? ' (ôn lại)' : ''}</p>
              {ph.kind !== 'result' && showText && <p className="big-text">{current.text}</p>}

              {ph.kind === 'speaking' && (
                <>
                  <p className="kid-msg">Đến lượt con nói!</p>
                  <MicIndicator level={speak.level} />
                  <button className="btn btn-primary btn-huge" onClick={speak.finish}>Xong ✓</button>
                </>
              )}
              {ph.kind === 'scoring' && <p className="kid-msg">Đang chấm… ⭐</p>}
              {ph.kind === 'no-speech' && <p className="kid-msg">Con chưa nói gì, thử lại nhé!</p>}
              <SpeakProblem phase={ph} />
              {ph.kind === 'result' && (
                <ResultPanel attempt={ph.attempt} sentence={current} formula={formula}
                  onPlayWord={(t) => void player.current?.playSegment(Math.max(0, t.startSec - 0.1), t.endSec + 0.1)} />
              )}

              {ph.kind !== 'speaking' && ph.kind !== 'scoring' && (
                <div className="row center wrap-gap">
                  <button className="btn" onClick={() => void player.current?.playSegment(current.startSec, current.endSec)}>🔊 Nghe lại</button>
                  <button className="btn" onClick={() => void player.current?.playSegment(current.startSec, current.endSec, 0.75)}>🐢 Nghe chậm</button>
                  {ph.kind === 'result' && ph.attempt.recordingId && (
                    <button className="btn" onClick={() => { player.current?.stop(); void playKidVoice(ph.attempt.recordingId!); }}>👂 Nghe con nói</button>
                  )}
                  <button className="btn" onClick={() => void speak.start(data.lesson, current, 'practice')}>🎤 Nói lại</button>
                  <button className="btn" disabled={index === 0} onClick={() => goTo(index - 1)}>← Câu trước</button>
                  <button className="btn btn-primary btn-big" onClick={() => goTo(index + 1)}>Tiếp →</button>
                </div>
              )}
            </div>
          )}

          {stage === 'done' && (
            <div className="stack center-text">
              <p className="celebrate">🎉</p>
              <h1>Con đã học hết bài!</h1>
              <p className="kid-msg">Đã đạt {data.sentences.length - review.length}/{data.sentences.length} câu ⭐</p>
              <div className="row center wrap-gap">
                {review.length > 0 && (
                  <button className="btn btn-primary btn-big" onClick={() => {
                    const q = reviewQueue(data.sentences, data.attempts.filter((a) => a.mode === 'practice'), formula);
                    setQueue(q);
                    setIndex(0);
                    const first = data.sentences.find((s) => s.id === q[0]);
                    if (first) void playThenSpeak(first);
                  }}>Ôn lại câu chưa đạt</button>
                )}
                <button className="btn btn-big" onClick={() => navigate('/')}>Về thư viện</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
