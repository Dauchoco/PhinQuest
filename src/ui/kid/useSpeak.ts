import { useCallback, useRef, useState } from 'react';
import type { Attempt, Lesson, Mode, Sentence } from '../../db/schema';
import { recordUtterance } from '../../audio/recorder';
import { scoreAndSave } from '../../lesson/practiceSession';
import { SpeechError } from '../../azure/speechService';

export type SpeakPhase =
  | { kind: 'idle' }
  | { kind: 'speaking' }
  | { kind: 'scoring' }
  | { kind: 'result'; attempt: Attempt }
  | { kind: 'no-speech' }
  | { kind: 'mic-error'; message: string };

/** Ghi âm một câu, chấm, lưu. Dùng chung cho Phần 1 và Phần 2. */
export function useSpeak(onSaved: (a: Attempt) => void) {
  const [phase, setPhase] = useState<SpeakPhase>({ kind: 'idle' });
  const [level, setLevel] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (lesson: Lesson, sentence: Sentence, mode: Mode) => {
    abortRef.current?.abort();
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
      if (abortRef.current !== ctrl) return;
      onSaved(attempt);
      setPhase({ kind: 'result', attempt });
    } catch (e) {
      if (e instanceof SpeechError && e.kind === 'no-speech') setPhase({ kind: 'no-speech' });
      else setPhase({ kind: 'mic-error', message: 'Có lỗi khi lưu. Hãy thử lại.' });
    }
  }, [onSaved]);

  /** Nút "Xong". */
  const finish = useCallback(() => abortRef.current?.abort(), []);

  /** Bỏ lượt đang ghi (khi chuyển câu). */
  const cancel = useCallback(() => {
    const c = abortRef.current;
    abortRef.current = null;
    c?.abort();
    setPhase({ kind: 'idle' });
  }, []);

  return { phase, level, start, finish, cancel, setPhase };
}
