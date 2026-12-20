import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { isTyping } from './isTyping';
import type { SubtitleCover } from '../../db/schema';
import { moveCover, resizeCover } from '../../lesson/cover';
import { formatTime } from '../../lesson/time';
import { stopClip } from '../../audio/playClip';

export interface SegmentPlayerHandle {
  /** Phát từ startSec đến endSec rồi dừng; resolve khi dừng (hết đoạn hoặc stop()). */
  playSegment(startSec: number, endSec: number, rate?: 1 | 0.75): Promise<void>;
  stop(): void;
  currentTime(): number;
  /** Video hiện tại dưới dạng ảnh JPEG (để làm ảnh bìa). */
  snapshot(): Promise<Blob | null>;
}

interface Props {
  src: string;
  cover: SubtitleCover;
  editableCover?: boolean;
  onCoverChange?: (c: SubtitleCover) => void;
  /** Bắt đầu kéo / đổi cỡ ô che: cả lần kéo là một bước hoàn tác. */
  onCoverDragStart?: () => void;
  showControls?: boolean;
  /** Giới hạn thanh tua trong đoạn của bài. */
  range?: { start: number; end: number };
  className?: string;
}

type VideoWithFrameCb = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number;
  preservesPitch?: boolean;
};

export const SegmentPlayer = forwardRef<SegmentPlayerHandle, Props>(function SegmentPlayer(
  { src, cover, editableCover, onCoverChange, onCoverDragStart, showControls, range, className }, ref,
) {
  const videoRef = useRef<VideoWithFrameCb>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    const v = videoRef.current;
    if (v) v.pause();
    const f = finishRef.current;
    finishRef.current = null;
    f?.();
  }, []);

  useImperativeHandle(ref, () => ({
    playSegment(startSec, endSec, rate = 1) {
      const v = videoRef.current;
      if (!v) return Promise.resolve();
      stop();
      stopClip(); // không phát chồng lên giọng bé đang nghe lại
      return new Promise<void>((resolve) => {
        finishRef.current = resolve;
        v.playbackRate = rate;
        v.preservesPitch = true;
        v.currentTime = startSec;
        const watch = () => {
          if (finishRef.current !== resolve) return;
          if (v.currentTime >= endSec - 0.02 || v.ended) { stop(); return; }
          if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(watch);
          else requestAnimationFrame(watch);
        };
        v.play().then(watch).catch(() => stop());
      });
    },
    stop,
    currentTime: () => videoRef.current?.currentTime ?? 0,
    snapshot() {
      const v = videoRef.current;
      if (!v || !v.videoWidth) return Promise.resolve(null);
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = Math.round((v.videoHeight / v.videoWidth) * 320);
      canvas.getContext('2d')?.drawImage(v, 0, 0, canvas.width, canvas.height);
      return new Promise((r) => canvas.toBlob((b) => r(b), 'image/jpeg', 0.8));
    },
  }), [stop]);

  useEffect(() => () => stop(), [stop]);

  // Kéo / đổi cỡ ô che bằng chuột
  const drag = (mode: 'move' | 'resize') => (e: React.PointerEvent) => {
    if (!editableCover || !onCoverChange || !wrapRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = wrapRef.current.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, c: cover };
    onCoverDragStart?.();
    // preventDefault giữ nguyên focus ở ô chữ vừa gõ; rời ô để Ctrl+Z sau đó hoàn tác việc kéo chứ không sửa chữ trong ô.
    const active = document.activeElement;
    if (active instanceof HTMLElement && isTyping(active)) active.blur();
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) / rect.width;
      const dy = (ev.clientY - start.y) / rect.height;
      onCoverChange(mode === 'move' ? moveCover(start.c, dx, dy) : resizeCover(start.c, dx, dy));
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const lo = range?.start ?? 0;
  const hi = range?.end ?? (videoRef.current?.duration || 0);

  return (
    <div className={className}>
      <div className="player-wrap" ref={wrapRef}>
        <video ref={videoRef} src={src} playsInline preload="auto" className="player-video"
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onLoadedMetadata={(e) => { if (range) e.currentTarget.currentTime = range.start; }} />
        {cover.enabled && (
          <div className={`subtitle-cover${editableCover ? ' editable' : ''}`} data-testid="subtitle-cover"
            style={{ left: `${cover.x * 100}%`, top: `${cover.y * 100}%`, width: `${cover.w * 100}%`, height: `${cover.h * 100}%` }}
            onPointerDown={drag('move')}>
            {editableCover && <span className="cover-hint">Kéo để di chuyển</span>}
            {editableCover && <span className="cover-handle" data-testid="cover-handle" onPointerDown={drag('resize')} />}
          </div>
        )}
      </div>
      {showControls && (
        <div className="player-controls row">
          <button className="btn-icon" aria-label={playing ? 'Tạm dừng' : 'Phát'}
            onClick={() => { const v = videoRef.current; if (!v) return; if (v.paused) { finishRef.current = null; void v.play(); } else v.pause(); }}>
            {playing ? '⏸' : '▶'}
          </button>
          <input type="range" aria-label="Tua video" min={lo} max={hi || lo + 1} step={0.1} value={time} style={{ flex: 1 }}
            onChange={(e) => { const v = videoRef.current; if (v) v.currentTime = Number(e.target.value); }} />
          <span className="small muted" style={{ minWidth: 70 }}>{formatTime(time, true)}</span>
        </div>
      )}
    </div>
  );
});
