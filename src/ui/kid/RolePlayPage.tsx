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
import { buildRolePlaySteps } from '../../lesson/rolePlay';
import { PRESETS } from '../../scoring/formula';

type Stage = 'start' | 'playing' | 'speak' | 'done';

export function RolePlayPage() {
  const { lessonId = '', speaker = 'B' } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const formula = settings?.formula ?? PRESETS.beginner;
  const { data, addLocalAttempt } = useLessonData(lessonId);
  const speak = useSpeak(addLocalAttempt);
  const player = useRef<SegmentPlayerHandle>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [stage, setStage] = useState<Stage>('start');
  const [lastHeard, setLastHeard] = useState<Sentence | null>(null);
  const runRef = useRef(0);

  const sentences = data && data !== 'missing' ? data.sentences : [];
  const steps = useMemo(() => buildRolePlaySteps(sentences, speaker), [sentences, speaker]);
  const byId = useMemo(() => new Map(sentences.map((s) => [s.id, s])), [sentences]);

  const runStep = useCallback(async (i: number) => {
    if (!data || data === 'missing') return;
    const run = ++runRef.current;
    speak.cancel();
    if (i >= steps.length) { player.current?.stop(); setStage('done'); return; }
    setStepIndex(i);
    const step = steps[i];
    if (step.kind === 'play') {
      setStage('playing');
      for (const id of step.sentenceIds) {
        const s = byId.get(id);
        if (!s) continue;
        setLastHeard(s);
        await player.current?.playSegment(s.startSec, s.endSec);
        if (runRef.current !== run) return;
      }
      void runStep(i + 1);
      return;
    }
    const s = byId.get(step.sentenceId);
    if (!s) { void runStep(i + 1); return; }
    setStage('speak');
    void speak.start(data.lesson, s, 'roleplay');
  }, [data, steps, byId, speak]);

  useEffect(() => () => { runRef.current++; }, []);

  if (data === null) return null;
  if (data === 'missing') {
    return <div className="kid page"><div className="card stack center-text"><h1>Bài này chưa sẵn sàng</h1>
      <button className="btn btn-primary btn-big" onClick={() => navigate('/')}>Về thư viện</button></div></div>;
  }

  const roleName = (sp: string) => data.lesson.speakerNames[sp] || sp;
  const step = steps[stepIndex];
  const current = step?.kind === 'speak' ? byId.get(step.sentenceId) : undefined;
  const ph = speak.phase;
  const totalSpeak = steps.filter((s) => s.kind === 'speak').length;
  const doneSpeak = steps.slice(0, stepIndex).filter((s) => s.kind === 'speak').length;

  return (
    <div className="kid">
      <div className="kid-top">
        <button className="btn" onClick={() => navigate('/')}>← Thư viện</button>
        <h2 className="kid-title">🎭 {data.lesson.title} — con là {roleName(speaker)}</h2>
        <span className="small muted">Lượt {Math.min(doneSpeak + (stage === 'speak' ? 1 : 0), totalSpeak)}/{totalSpeak}</span>
      </div>
      <div className="kid-stage">
        <SegmentPlayer ref={player} src={data.videoUrl} cover={data.lesson.subtitleCover} className="kid-video" />
        <div className="kid-panel card">
          {stage === 'start' && (
            <div className="stack center-text">
              <p className="kid-msg">Con đóng vai {roleName(speaker)}. Nghe bạn nói rồi đến lượt con nhé!</p>
              <button className="btn btn-primary btn-huge" onClick={() => void runStep(0)}>▶ Bắt đầu</button>
            </div>
          )}
          {stage === 'playing' && (
            <div className="stack center-text">
              <p className="kid-msg">🎧 {lastHeard ? roleName(lastHeard.speaker) : ''} đang nói…</p>
            </div>
          )}
          {stage === 'speak' && current && (
            <div className="stack center-text">
              {lastHeard && <p className="muted">{roleName(lastHeard.speaker)}: “{lastHeard.text}”</p>}
              <p className="small muted">Lượt của con ({roleName(speaker)}):</p>
              {ph.kind !== 'result' && <p className="big-text">{current.text}</p>}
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
                  <button className="btn" onClick={() => void player.current?.playSegment(current.startSec, current.endSec)}>🔈 Nghe mẫu</button>
                  {ph.kind === 'result' && ph.attempt.recordingId && (
                    <button className="btn" onClick={() => { player.current?.stop(); void playKidVoice(ph.attempt.recordingId!); }}>👂 Nghe con nói</button>
                  )}
                  <button className="btn" onClick={() => void speak.start(data.lesson, current, 'roleplay')}>🎤 Nói lại</button>
                  <button className="btn btn-primary btn-big" onClick={() => void runStep(stepIndex + 1)}>Tiếp tục ▶</button>
                </div>
              )}
            </div>
          )}
          {stage === 'done' && (
            <div className="stack center-text">
              <p className="celebrate">🎉</p>
              <h1>Con đã nhập vai xong!</h1>
              <div className="row center wrap-gap">
                <button className="btn btn-primary btn-big" onClick={() => void runStep(0)}>Chơi lại</button>
                <button className="btn btn-big" onClick={() => navigate('/')}>Về thư viện</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
