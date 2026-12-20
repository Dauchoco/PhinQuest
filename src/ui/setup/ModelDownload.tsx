import { useState } from 'react';
import { getSpeechService, SpeechError, speechErrorMessage, type LoadProgress } from '../../azure/speechService';
import { WHISPER_APPROX_MB } from '../../local/model';
import { Banner } from '../common/Banner';

export function percentOf(p: LoadProgress | null): number {
  if (!p || p.totalBytes <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((p.loadedBytes / p.totalBytes) * 100)));
}

export function ModelProgress({ progress }: { progress: LoadProgress | null }) {
  const pct = percentOf(progress);
  const mb = (b: number) => Math.round(b / 1_000_000);
  return (
    <div className="stack">
      <div className="progress model-progress" role="progressbar" aria-label="Tiến độ tải bộ nghe giọng nói"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="muted small">
        {progress && progress.totalBytes > 0 ? `${pct}% (${mb(progress.loadedBytes)} / ${mb(progress.totalBytes)} MB)` : 'Đang bắt đầu tải…'}
      </span>
    </div>
  );
}

/** Tải bộ nghe giọng nói (mô hình Whisper) về trình duyệt. Chỉ phải tải một lần. */
export function ModelDownload({ onReady }: { onReady: () => void }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState<LoadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setState('loading');
    setError(null);
    setProgress(null);
    try {
      await getSpeechService().prepare?.(setProgress);
      setProgress((p) => ({ loadedBytes: p?.totalBytes || 1, totalBytes: p?.totalBytes || 1 }));
      setState('done');
      onReady();
    } catch (e) {
      const err = e instanceof SpeechError ? e : new SpeechError('model', String(e));
      setError(speechErrorMessage(err));
      setState('error');
    }
  }

  return (
    <div className="stack">
      <p>Bộ nghe giọng nói giúp máy tách lời từ video và chấm phát âm của bé, ngay trên máy này, không gửi tiếng
        của bé đi đâu. Tải một lần, khoảng {WHISPER_APPROX_MB} MB; các lần sau trình duyệt dùng lại, không phải tải nữa.</p>
      {state === 'idle' && (
        <button className="btn btn-primary btn-big" onClick={start}>Tải bộ nghe giọng nói</button>
      )}
      {(state === 'loading' || state === 'done') && <ModelProgress progress={progress} />}
      {state === 'loading' && <p className="muted small">Đang tải… Đừng đóng trang này.</p>}
      {state === 'done' && <Banner kind="ok">Đã tải xong. Máy sẵn sàng nghe giọng nói.</Banner>}
      {state === 'error' && (
        <>
          <Banner kind="error">{error}</Banner>
          <button className="btn btn-primary" onClick={start}>Thử lại</button>
        </>
      )}
    </div>
  );
}
