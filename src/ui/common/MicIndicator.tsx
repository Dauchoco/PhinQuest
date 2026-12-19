export function MicIndicator({ level }: { level: number }) {
  const bars = [0.3, 0.6, 1, 0.6, 0.3];
  const amp = Math.min(1, level * 12);
  return (
    <div className="mic-indicator" aria-hidden="true">
      <span className="mic">🎤</span>
      {bars.map((b, i) => <span key={i} className="bar" style={{ height: `${12 + 40 * b * amp}px` }} />)}
    </div>
  );
}
