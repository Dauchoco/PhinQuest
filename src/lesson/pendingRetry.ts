import { deleteAttempt, deletePendingWav, getPendingWav, listAttempts, updateAttempt } from '../db/db';
import { getSpeechService, SpeechError } from '../azure/speechService';

let running: Promise<{ scored: number; stillPending: number }> | null = null;

/**
 * Chấm lại các lượt nói chưa chấm được. Lỗi chung của dịch vụ (mạng, hết lượt, khoá sai, chưa tải được bộ nghe)
 * thì dừng, để lần sau. Lỗi không rõ có thể chỉ do một lượt, nên bỏ qua lượt đó và chấm tiếp.
 */
export function retryPending(): Promise<{ scored: number; stillPending: number }> {
  if (!running) running = run().finally(() => { running = null; });
  return running;
}

async function run(): Promise<{ scored: number; stillPending: number }> {
  const pending = await listAttempts({ status: 'pending' });
  let scored = 0;
  let skipped = 0;
  for (let i = 0; i < pending.length; i++) {
    const a = pending[i];
    const wav = await getPendingWav(a.id);
    if (!wav) continue;
    try {
      const r = await getSpeechService().assess(wav, a.sentenceText, a.locale);
      await updateAttempt({ ...a, status: 'scored', components: r.components, words: r.words, raw: r.raw });
      await deletePendingWav(a.id);
      scored++;
    } catch (e) {
      if (e instanceof SpeechError && e.kind === 'no-speech') { await deleteAttempt(a.id); continue; }
      if (!(e instanceof SpeechError) || e.kind === 'unknown') { skipped++; continue; }
      return { scored, stillPending: skipped + pending.length - i };
    }
  }
  return { scored, stillPending: skipped };
}
