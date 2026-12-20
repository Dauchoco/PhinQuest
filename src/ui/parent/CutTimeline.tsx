import { useRef, useState, type PointerEvent } from 'react';
import type { CutState } from '../../lesson/cuts';
import { formatTime } from '../../lesson/time';

/**
 * Thanh thời gian để cắt video thành nhiều đoạn (giống CapCut/Premiere).
 * Bấm lên thanh để tua; vạch cắt kéo được, bấm để chọn, nút × để xoá.
 */
export function CutTimeline({ duration, current, state, selected, onSeek, onHover, onDragStart, onMoveCut, onSelectCut, onRemoveCut }: {
  duration: number;
  current: number;
  state: CutState;
  selected: number | null;
  onSeek: (t: number) => void;
  onHover: (t: number | null) => void;
  /** Bắt đầu kéo một vạch: cả lần kéo là một bước hoàn tác. */
  onDragStart?: () => void;
  onMoveCut: (i: number, t: number) => void;
  onSelectCut: (i: number | null) => void;
  onRemoveCut: (i: number) => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const dragging = useRef<number | null>(null);

  const timeAt = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect();
    return Math.min(duration, Math.max(0, ((clientX - r.left) / r.width) * duration));
  };
  const pct = (t: number) => `${(t / duration) * 100}%`;
  const bounds = [0, ...state.cuts, duration];

  const move = (e: PointerEvent) => {
    const t = timeAt(e.clientX);
    setHover(t);
    onHover(t);
    if (dragging.current !== null && (e.buttons & 1)) onMoveCut(dragging.current, t);
  };
  const leave = () => { setHover(null); onHover(null); };

  return (
    <div className="cut-timeline-wrap">
      <div ref={bar} className="cut-timeline" data-testid="cut-timeline" role="group" aria-label="Thanh cắt video"
        onPointerMove={move} onPointerLeave={leave}
        onPointerDown={(e) => { if (e.button === 0) { onSelectCut(null); onSeek(timeAt(e.clientX)); } }}
        onPointerUp={() => { dragging.current = null; }}
        onPointerCancel={() => { dragging.current = null; }}
        onLostPointerCapture={() => { dragging.current = null; }}>
        {state.segs.map((m, i) => (
          <div key={i} className={`cut-seg${m.skipped ? ' skipped' : ''}${i === state.segs.length - 1 ? ' last' : ''}`}
            style={{ left: pct(bounds[i]), width: pct(bounds[i + 1] - bounds[i]) }}>
            <span className="cut-seg-num">{m.skipped ? '✕' : i + 1}</span>
          </div>
        ))}
        <div className="cut-playhead" style={{ left: pct(current) }} aria-hidden />
        {hover !== null && (
          <div className="cut-hover" data-testid="cut-hover" style={{ left: pct(hover) }}>
            <span>{formatTime(hover)}</span>
          </div>
        )}
        {state.cuts.map((c, i) => (
          <div key={i} data-testid={`cut-${i}`} className={`cut-mark${selected === i ? ' selected' : ''}`} style={{ left: pct(c) }}
            title={`Vạch cắt ở ${formatTime(c, true)}. Kéo để chỉnh, bấm rồi nhấn Delete để xoá.`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.button !== 0) return;
              onSelectCut(i);
              onDragStart?.();
              dragging.current = i;
              bar.current?.setPointerCapture(e.pointerId);
            }}>
            <button type="button" className="cut-remove" aria-label={`Xoá vạch cắt ở ${formatTime(c)}`}
              onPointerDown={(e) => e.stopPropagation()} onClick={() => onRemoveCut(i)}>×</button>
          </div>
        ))}
      </div>
      <div className="row small muted"><span>0:00</span><span className="spacer" /><span>{formatTime(duration)}</span></div>
    </div>
  );
}
