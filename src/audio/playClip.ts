/** Phát một đoạn [start, end] giây của file âm thanh/video (chỉ phần tiếng). Chỉ một đoạn phát cùng lúc. */
let current: { el: HTMLAudioElement; url: string; timer: number } | null = null;

export function stopClip() {
  if (!current) return;
  current.el.pause();
  window.clearTimeout(current.timer);
  URL.revokeObjectURL(current.url);
  current = null;
}

export async function playClip(blob: Blob, start = 0, end: number | null = null): Promise<void> {
  stopClip();
  const url = URL.createObjectURL(blob);
  const el = new Audio(url);
  const me = { el, url, timer: 0 };
  current = me;
  await new Promise<void>((resolve) => {
    if (el.readyState >= 1) resolve();
    else el.addEventListener('loadedmetadata', () => resolve(), { once: true });
    el.addEventListener('error', () => resolve(), { once: true });
  });
  if (current !== me) return;
  el.currentTime = start;
  el.addEventListener('ended', () => { if (current === me) stopClip(); }, { once: true });
  await el.play().catch(() => undefined);
  if (end !== null && current === me) me.timer = window.setTimeout(() => { if (current === me) stopClip(); }, Math.max(0, end - start) * 1000 + 150);
}
