import { useCallback, useEffect, useRef, useState } from 'react';
import type { Attempt, Lesson, Mode, Sentence } from '../../db/schema';
import { recordUtterance } from '../../audio/recorder';
import { scoreAndSave } from '../../lesson/practiceSession';
import { SpeechError } from '../../azure/speechService';
import { stopClip } from '../../audio/playClip';

export type SpeakPhase =
  | { kind: 'idle' }
  | { kind: 'speaking' }
  | { kind: 'scoring' }
  | { kind: 'result'; attempt: Attempt }
  | { kind: 'no-speech' }
  | { kind: 'mic-error'; message: string }
  | { kind: 'save-error'; message: string };

const QUOTA_MSG = 'Trình duyệt hết chỗ lưu. Vào Chỗ của mẹ → Thống kê để xoá bớt bản ghi giọng cũ hoặc bài không dùng nữa.';

/** Ghi âm một câu, chấm, lưu. Dùng chung cho Phần 1 và Phần 2. */
export function useSpeak(onSaved: (a: Attempt) => void) {
  const [phase, setPhase] = useState<SpeakPhase>({ kind: 'idle' });
  const [level, setLevel] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (lesson: Lesson, sentence: Sentence, mode: Mode) => {
    abortRef.current?.abort();
    stopClip(); // đang phát lại giọng bé thì tắt, kẻo micro thu lại tiếng loa
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase({ kind: 'speaking' });
    const rec = await recordUtterance({ signal: ctrl.signal, onLevel: setLevel });
    setLevel(0);
    if (abortRef.current !== ctrl) return; // đã chuyển câu khác
    if (rec.kind === 'no-speech') { setPhase({ kind: 'no-speech' }); return; }
    if (rec.kind === 'mic-error') { setPhase({ kind: 'mic-error', message: rec.message }); return; }
    setPhase({ kind: 'scoring' });
    try {
      const attempt = await scoreAndSave({ lesson, sentence, mode, rec });
      onSaved(attempt); // đã lưu thì luôn tính vào tiến độ, kể cả khi bé đã sang câu khác
      if (abortRef.current !== ctrl) return;
      setPhase({ kind: 'result', attempt });
    } catch (e) {
      if (abortRef.current !== ctrl) return;
      if (e instanceof SpeechError && e.kind === 'no-speech') setPhase({ kind: 'no-speech' });
      else if ((e as { name?: string })?.name === 'QuotaExceededError') setPhase({ kind: 'save-error', message: QUOTA_MSG });
      else setPhase({ kind: 'save-error', message: 'Có lỗi khi lưu lượt nói. Tải lại trang rồi thử lại.' });
    }
  }, [onSaved]);

  /** Nút "Xong". */
  const finish = useCallback(() => abortRef.current?.abort(), []);

  /** Bỏ lượt đang ghi (khi chuyển câu). */
  const cancel = useCallback(() => {
    const c = abortRef.current;
    abortRef.current = null;
    c?.abort();
    stopClip();
    setPhase({ kind: 'idle' });
  }, []);

  // Rời trang khi đang ghi: tắt micro ngay và bỏ lượt đó.
  useEffect(() => () => {
    const c = abortRef.current;
    abortRef.current = null;
    c?.abort();
    stopClip();
  }, []);

  return { phase, level, start, finish, cancel, setPhase };
}
