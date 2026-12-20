import { getRecording } from '../../db/db';
import { playClip } from '../../audio/playClip';

/** Phát lại bản ghi giọng của bé (nếu còn). */
export async function playKidVoice(recordingId: string): Promise<void> {
  const blob = await getRecording(recordingId);
  if (blob) await playClip(blob);
}
