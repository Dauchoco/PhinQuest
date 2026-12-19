import { deleteAttempt, deletePendingWav, getPendingWav, listAttempts, updateAttempt } from '../db/db';
import { getSpeechService, SpeechError } from '../azure/speechService';

let running: Promise<{ scored: number; stillPending: number }> | null = null;

/** Chấm lại các lượt nói chưa chấm được. Gặp lỗi dịch vụ thì dừng, để lần sau. */
export function retryPending(): Promise<{ scored: number; stillPending: number }> {
  if (!running) running = run().finally(() => { running = null; });
  return running;
}

async function run(): Promise<{ scored: number; stillPending: number }> {
  const pending = await listAttempts({ status: 'pending' });
  let scored = 0;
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
      return { scored, stillPending: pending.length - i };
    }
  }
  return { scored, stillPending: 0 };
}
