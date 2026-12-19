/** "m:ss" hoặc "m:ss.s" hoặc số giây → giây; sai định dạng → null. */
export function parseTime(text: string): number | null {
  const t = text.trim();
  const m = /^(?:(\d+):)?(\d+(?:[.,]\d+)?)$/.exec(t);
  if (!m) return null;
  const sec = parseFloat(m[2].replace(',', '.'));
  if (m[1] !== undefined && sec >= 60) return null;
  return (m[1] ? parseInt(m[1], 10) * 60 : 0) + sec;
}

export function formatTime(sec: number, tenths = false): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  const secText = tenths ? rest.toFixed(1).padStart(4, '0') : String(Math.floor(rest)).padStart(2, '0');
  return `${m}:${secText}`;
}
