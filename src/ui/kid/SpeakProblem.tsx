import type { SpeakPhase } from './useSpeak';

/** Báo lỗi khi bé nói (micro hoặc không lưu được), dùng chung cho Phần 1 và Phần 2. */
export function SpeakProblem({ phase }: { phase: SpeakPhase }) {
  if (phase.kind !== 'mic-error' && phase.kind !== 'save-error') return null;
  return (
    <div className="stack">
      <p className="kid-msg">{phase.kind === 'mic-error' ? 'Micro chưa bật. Nhờ mẹ giúp nhé!' : 'Chưa lưu được. Nhờ mẹ giúp nhé!'}</p>
      <p className="small muted">Cho người lớn: {phase.message}</p>
    </div>
  );
}
