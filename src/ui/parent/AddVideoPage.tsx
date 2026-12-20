import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { importSegments, validateSource, type ImportStage, type SegmentResult } from '../../lesson/importVideo';
import { addCut, initialCuts, moveCut, removeCut, segmentsOf, setSegMeta, type CutState } from '../../lesson/cuts';
import { formatTime } from '../../lesson/time';
import { Banner } from '../common/Banner';
import { ModelProgress } from '../setup/ModelDownload';
import { CutTimeline } from './CutTimeline';
import { isTyping } from '../common/isTyping';
import { useHistory, useUndoKeys } from '../common/useHistory';
import { UndoButtons } from '../common/UndoButtons';
import { getSpeechService, SpeechError, speechErrorMessage, type LoadProgress } from '../../azure/speechService';

type Stage = 'model' | ImportStage;

const sameCuts = (a: CutState, b: CutState) => JSON.stringify(a) === JSON.stringify(b);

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
  const [current, setCurrent] = useState(0);
  const cutsH = useHistory<CutState>(initialCuts(), sameCuts);
  const cuts = cutsH.value;
  const setCuts = cutsH.set;
  const [selected, setSelected] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [jobIndex, setJobIndex] = useState(0);
  const [results, setResults] = useState<SegmentResult[] | null>(null);
  const [cancelledAt, setCancelledAt] = useState(false);
  const [modelProgress, setModelProgress] = useState<LoadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hoverRef = useRef<number | null>(null);
  const stopAtRef = useRef<number | null>(null);
  const previewSeekRef = useRef(false); // lần tua sắp tới là do nút Nghe thử
  const abortRef = useRef<AbortController | null>(null);
  const navigate = useNavigate();

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  // Rời trang khi đang tách lời thì huỷ luôn (không để việc chạy ngầm rồi tự nhảy sang trang sửa bài).
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; abortRef.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  const fileBase = file ? file.name.replace(/\.[^.]+$/, '') : '';
  const segments = duration > 0 ? segmentsOf(cuts, duration, fileBase) : [];
  const jobs = segments.filter((s) => !s.skipped);
  const sourceProblem = file && duration > 0 ? validateSource(file, duration) : null;
  const blocked = !!sourceProblem || jobs.length === 0 || jobs.some((s) => s.problem);

  const cutHere = () => {
    const t = hoverRef.current ?? videoRef.current?.currentTime ?? 0;
    setCuts((c) => addCut(c, t, duration));
    setSelected(null); // số thứ tự vạch đổi khi thêm vạch, bỏ chọn để Delete không xoá nhầm
  };

  // Hoàn tác / làm lại: bỏ chọn vạch vì số thứ tự vạch có thể đổi (tránh Delete xoá nhầm).
  const undoCut = () => { cutsH.undo(); setSelected(null); };
  const redoCut = () => { cutsH.redo(); setSelected(null); };
  useUndoKeys(undoCut, redoCut, !!url && duration > 0 && !running && !results);

  // Phím tắt: S cắt (ở chỗ chuột nếu chuột trên thanh, không thì ở chỗ đang phát), ←/→ 1 giây, Space phát/dừng, Delete xoá vạch.
  useEffect(() => {
    if (!url || running || duration === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const v = videoRef.current;
      const onVideo = e.target === v; // khung video tự xử lý Space và mũi tên
      if (e.key === 's' || e.key === 'S') { e.preventDefault(); if (!e.repeat) cutHere(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected !== null) {
        if (e.repeat) { e.preventDefault(); return; }
        e.preventDefault();
        setCuts((c) => removeCut(c, selected));
        setSelected(null);
        return;
      }
      if (!v || onVideo) return;
      if (e.key === ' ') { e.preventDefault(); if (v.paused) void v.play(); else v.pause(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); v.currentTime = Math.max(0, v.currentTime - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); v.currentTime = Math.min(duration, v.currentTime + 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // chạy lại mỗi lần vẽ để luôn thấy trạng thái mới nhất

  function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    setResults(null);
    setCancelledAt(false);
    stopAtRef.current = null;
    setFile(f);
    setUrl(URL.createObjectURL(f));
    setDuration(0);
    setCurrent(0);
    cutsH.reset(initialCuts());
    setSelected(null);
  }

  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    stopAtRef.current = null;
    v.currentTime = t;
  };
  const playSegment = (start: number, end: number) => {
    const v = videoRef.current;
    if (!v) return;
    if (Math.abs(v.currentTime - start) > 0.01) previewSeekRef.current = true;
    v.currentTime = start;
    stopAtRef.current = end;
    void v.play();
  };

  async function start() {
    if (!file || blocked) return;
    setError(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const stopSpeech = () => getSpeechService().cancel?.();
    ctrl.signal.addEventListener('abort', stopSpeech);
    videoRef.current?.pause();
    setRunning(true);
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
      const out = await importSegments(file, jobs.map((s) => ({ start: s.start, end: s.end, title: s.name })),
        (i, st) => { setJobIndex(i); setStage(st); }, ctrl.signal);
      if (!mounted.current) return;
      if (out.length === 1) {
        if (out[0].lessonId) { navigate(`/me/bai/${out[0].lessonId}`); return; }
        throw new Error(out[0].error ?? 'Có lỗi khi xử lý video.');
      }
      setResults(out);
    } catch (e) {
      if (!mounted.current) return;
      const partial = (e as { partial?: SegmentResult[] }).partial;
      if (partial && partial.some((r) => r.lessonId)) { setCancelledAt(true); setResults(partial); return; }
      setError((e as Error).message);
    } finally {
      ctrl.signal.removeEventListener('abort', stopSpeech);
      if (mounted.current) { setRunning(false); setStage(null); }
    }
  }

  if (results) {
    const ok = results.filter((r) => r.lessonId);
    return (
      <div className="card stack">
        <h1>Đã tạo {ok.length} bài</h1>
        {cancelledAt && <Banner kind="warn">Đã huỷ. Các bài dưới đây đã làm xong và được giữ lại; các đoạn còn lại chưa tạo.
          Muốn tạo tiếp thì thêm lại video và đánh dấu "Bỏ đoạn này" cho các đoạn đã có.</Banner>}
        <p className="muted">Mỗi bài đang là nháp. Mẹ mở từng bài để xem lại các câu, đặt tên vai rồi bấm <b>Lưu bài</b> thì bé mới thấy.
          Các bài này cũng nằm ở trang Thống kê, mục <b>Từng bài</b> (nút Sửa).</p>
        <ul className="result-list">
          {results.map((r, i) => (
            <li key={i} className="row gap">
              {r.lessonId
                ? <><span>✔ {r.title}</span><Link className="btn btn-small" to={`/me/bai/${r.lessonId}`}>Mở để kiểm tra</Link></>
                : <span className="warn">✖ {r.title}: {r.error}</span>}
            </li>
          ))}
        </ul>
        <div className="row gap">
          <button className="btn" onClick={() => { setResults(null); setCancelledAt(false); setFile(null); setUrl(null); setDuration(0); }}>Thêm video khác</button>
          <Link className="btn" to="/me">Về trang Thống kê</Link>
        </div>
      </div>
    );
  }

  const createLabel = jobs.length > 1 ? `Tạo ${jobs.length} bài` : 'Tạo bài';

  return (
    <div className="card stack">
      <h1>Thêm bài mới</h1>
      {!file && <Banner kind="info">Video YouTube: hãy tải về máy thành file trước (nên chọn dạng mp4), rồi chọn file đó ở đây.</Banner>}

      {!running && (
        <label
          className={`dropzone${dragOver ? ' over' : ''}${file ? ' compact' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files[0]); }}
        >
          <input type="file" accept="video/*" data-testid="video-file" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <strong>{file ? `Đã chọn: ${file.name}` : 'Bấm để chọn file video'}</strong>
          <span className="muted small">{file ? 'bấm để đổi file khác' : 'hoặc kéo thả file vào đây'}</span>
        </label>
      )}

      {url && (
        <div className="stack">
          <video ref={videoRef} src={url} controls className="preview-video"
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              setCurrent(v.currentTime);
              if (stopAtRef.current !== null && v.currentTime >= stopAtRef.current) { v.pause(); stopAtRef.current = null; }
            }}
            onSeeking={() => {
              // Mẹ tự tua chỗ khác (thanh của video, phím mũi tên…) thì thôi dừng ở cuối đoạn đang nghe thử.
              if (previewSeekRef.current) previewSeekRef.current = false; else stopAtRef.current = null;
            }}
            onSeeked={(e) => setCurrent(e.currentTarget.currentTime)}
            onError={() => setError('Trình duyệt không phát được file này. Hãy tải lại video dạng mp4.')} />

          {duration > 0 && !running && (
            <>
              <div className="row gap">
                <button className="btn btn-primary" onClick={cutHere}>✂ Cắt tại đây (S)</button>
                <UndoButtons canUndo={cutsH.canUndo} canRedo={cutsH.canRedo} onUndo={undoCut} onRedo={redoCut} />
                <span className="muted small">
                  Muốn tách thành nhiều bài: đưa chuột lên thanh dưới đến chỗ chuyển chủ đề rồi nhấn phím <b>S</b>{' '}
                  (hoặc phát video đến đó rồi bấm nút). Kéo vạch để chỉnh, bấm vạch rồi nhấn <b>Delete</b> để xoá.{' '}
                  Phím ← → lùi/tiến 1 giây, phím cách để phát/dừng, <b>Ctrl+Z</b> hoàn tác, <b>Ctrl+Y</b> làm lại.
                </span>
              </div>
              <CutTimeline duration={duration} current={current} state={cuts} selected={selected}
                onSeek={seek} onHover={(t) => { hoverRef.current = t; }}
                onDragStart={cutsH.breakGroup}
                onMoveCut={(i, t) => setCuts((c) => moveCut(c, i, t, duration), 'drag')}
                onSelectCut={setSelected}
                onRemoveCut={(i) => { setCuts((c) => removeCut(c, i)); setSelected(null); }} />

              <div className="stack segment-list">
                {segments.map((s) => (
                  <div key={s.index} className={`segment-row${s.skipped ? ' skipped' : ''}`}>
                    <div className="row gap">
                      <span className="seg-badge">{s.index + 1}</span>
                      <input aria-label={`Tên đoạn ${s.index + 1}`} value={cuts.segs[s.index].name ?? ''} placeholder={s.name}
                        disabled={s.skipped} onFocus={cutsH.breakGroup}
                        onChange={(e) => setCuts((c) => setSegMeta(c, s.index, { name: e.target.value || null }), `name-${s.index}`)} />
                      <span className="small muted">{formatTime(s.start)} – {formatTime(s.end)} ({formatTime(s.end - s.start)})</span>
                      <button className="btn btn-small" onClick={() => playSegment(s.start, s.end)}>▶ Nghe thử</button>
                      <label className="row gap small">
                        <input type="checkbox" aria-label={`Bỏ đoạn ${s.index + 1}`} checked={s.skipped}
                          onChange={(e) => setCuts((c) => setSegMeta(c, s.index, { skipped: e.target.checked }))} />
                        Bỏ đoạn này
                      </label>
                    </div>
                    {s.problem && <p className="warn small">{s.problem}</p>}
                  </div>
                ))}
              </div>
              {sourceProblem && <Banner kind="warn">{sourceProblem}</Banner>}
              {jobs.length === 0 && <Banner kind="warn">Mẹ đang bỏ hết các đoạn. Hãy giữ lại ít nhất một đoạn.</Banner>}
              <button className="btn btn-primary btn-big" disabled={blocked} onClick={start}>{createLabel}</button>
            </>
          )}
        </div>
      )}

      {running && (
        <div className="stack" aria-live="polite">
          {jobs.length > 1 && <p><b>Đang làm bài {jobIndex + 1}/{jobs.length}: {jobs[jobIndex]?.name}</b></p>}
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
