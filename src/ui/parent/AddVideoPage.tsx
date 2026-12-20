import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { importVideo, validateImport, type ImportStage } from '../../lesson/importVideo';
import { formatTime, parseTime } from '../../lesson/time';
import { Banner } from '../common/Banner';
import { ModelProgress } from '../setup/ModelDownload';
import { getSpeechService, SpeechError, speechErrorMessage, type LoadProgress } from '../../azure/speechService';

type Stage = 'model' | ImportStage;

const STAGES: { id: Stage; label: string }[] = [
  { id: 'model', label: 'Chuẩn bị bộ nghe giọng nói (lần đầu phải tải về, khoảng 80 MB)' },
  { id: 'saving', label: 'Đang lưu video vào trình duyệt' },
  { id: 'extracting', label: 'Đang chuẩn bị âm thanh' },
  { id: 'transcribing', label: 'Máy đang nghe video…' },
];

export function AddVideoPage() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [fromText, setFromText] = useState('0:00');
  const [toText, setToText] = useState('0:00');
  const [stage, setStage] = useState<Stage | null>(null);
  const [modelProgress, setModelProgress] = useState<LoadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const navigate = useNavigate();
  const busy = stage !== null && stage !== 'done';

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  // Rời trang khi đang tách lời thì huỷ luôn (không để việc chạy ngầm rồi tự nhảy sang trang sửa bài).
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; abortRef.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    setFile(f);
    setUrl(URL.createObjectURL(f));
    setDuration(0);
  }

  const from = parseTime(fromText);
  const to = parseTime(toText);
  const validation = file && duration > 0
    ? (from === null || to === null ? 'Thời gian viết dạng phút:giây, ví dụ 1:05.' : validateImport(file, from, to, duration))
    : null;

  async function start() {
    if (!file || from === null || to === null) return;
    setError(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const stopSpeech = () => getSpeechService().cancel?.();
    ctrl.signal.addEventListener('abort', stopSpeech);
    try {
      setModelProgress(null);
      setStage('model');
      try {
        await getSpeechService().prepare?.(setModelProgress);
      } catch (e) {
        if (ctrl.signal.aborted) throw new Error('Đã huỷ.');
        throw new Error(speechErrorMessage(e instanceof SpeechError ? e : new SpeechError('model', String(e))));
      }
      if (ctrl.signal.aborted) throw new Error('Đã huỷ.');
      const id = await importVideo(file, from, to, setStage, ctrl.signal);
      if (mounted.current) navigate(`/me/bai/${id}`);
    } catch (e) {
      if (!mounted.current) return;
      setError((e as Error).message);
      setStage(null);
    } finally {
      ctrl.signal.removeEventListener('abort', stopSpeech);
    }
  }

  const setHere = (which: 'from' | 'to') => {
    const t = formatTime(videoRef.current?.currentTime ?? 0, true);
    if (which === 'from') setFromText(t); else setToText(t);
  };

  return (
    <div className="card stack">
      <h1>Thêm bài mới</h1>
      <Banner kind="info">Video YouTube: hãy tải về máy thành file trước (nên chọn dạng mp4), rồi chọn file đó ở đây.</Banner>

      {!busy && (
        <label
          className={`dropzone${dragOver ? ' over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files[0]); }}
        >
          <input type="file" accept="video/*" data-testid="video-file" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <strong>{file ? `Đã chọn: ${file.name}` : 'Bấm để chọn file video'}</strong>
          <span className="muted small">hoặc kéo thả file vào đây</span>
        </label>
      )}

      {url && (
        <div className="stack">
          <video ref={videoRef} src={url} controls className="preview-video"
            onLoadedMetadata={(e) => { const d = e.currentTarget.duration; setDuration(d); setToText(formatTime(d, true)); }}
            onError={() => setError('Trình duyệt không phát được file này. Hãy tải lại video dạng mp4.')} />
          <div className="row">
            <div className="field">
              <label htmlFor="range-from">Từ (phút:giây)</label>
              <div className="row">
                <input id="range-from" value={fromText} onChange={(e) => setFromText(e.target.value)} style={{ width: 110 }} disabled={busy} />
                <button className="btn" onClick={() => setHere('from')} disabled={busy}>Đặt tại đây</button>
              </div>
            </div>
            <div className="field">
              <label htmlFor="range-to">Đến (phút:giây)</label>
              <div className="row">
                <input id="range-to" value={toText} onChange={(e) => setToText(e.target.value)} style={{ width: 110 }} disabled={busy} />
                <button className="btn" onClick={() => setHere('to')} disabled={busy}>Đặt tại đây</button>
              </div>
            </div>
            {from !== null && to !== null && to > from && (
              <span className="muted">Độ dài đoạn: {formatTime(to - from)}</span>
            )}
          </div>
          <p className="muted small">Mặc định lấy cả video. Phát video đến chỗ cần rồi bấm "Đặt tại đây".</p>
          {validation && <Banner kind="warn">{validation}</Banner>}
          {!busy && (
            <button className="btn btn-primary btn-big" disabled={!!validation || duration === 0} onClick={start}>
              Bắt đầu tách lời
            </button>
          )}
        </div>
      )}

      {busy && (
        <div className="stack" aria-live="polite">
          <ol className="stage-list">
            {STAGES.map((s) => {
              const idx = STAGES.findIndex((x) => x.id === stage);
              const mine = STAGES.findIndex((x) => x.id === s.id);
              return <li key={s.id} className={mine < idx ? 'done' : mine === idx ? 'current' : ''}>{mine < idx ? '✔ ' : mine === idx ? '⏳ ' : ''}{s.label}</li>;
            })}
          </ol>
          {stage === 'model' && modelProgress
            ? <ModelProgress progress={modelProgress} />
            : <div className="progress-indeterminate"><span /></div>}
          <p className="muted small">Có thể mất vài phút. Đừng đóng hay rời trang này (rời trang là huỷ).</p>
          <button className="btn" onClick={() => abortRef.current?.abort()}>Huỷ</button>
        </div>
      )}

      {error && <Banner kind="error">{error}</Banner>}
    </div>
  );
}
