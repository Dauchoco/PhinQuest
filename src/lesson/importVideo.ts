import type { Lesson, StoredVideo } from '../db/schema';
import { deleteLesson, deleteVideo, replaceSentences, saveLesson, saveVideo as dbSaveVideo } from '../db/db';
import { decodeSegment } from '../audio/decode';
import { encodeWav } from '../audio/wav';
import { markImporting, unmarkImporting } from './orphanVideos';
import { getSpeechService, SpeechError, speechErrorMessage } from '../azure/speechService';
import { phrasesToSentences } from './segment';
import { DEFAULT_COVER } from './cover';

export const MAX_FILE_BYTES = 1_000_000_000;
export const MAX_RANGE_SEC = 15 * 60;
/** Video gốc dài hơn thì đọc tiếng có thể hết bộ nhớ (trình duyệt giải mã cả file). */
export const MAX_SOURCE_SEC = 60 * 60;
export type ImportStage = 'saving' | 'extracting' | 'transcribing' | 'done';

export class ImportError extends Error {
  constructor(message: string) { super(message); this.name = 'ImportError'; }
}

export function validateImport(
  file: { size: number; type: string }, startSec: number, endSec: number, durationSec: number,
): string | null {
  if (!file.type.startsWith('video/')) return 'File này không phải video. Hãy chọn file video (ví dụ .mp4).';
  if (file.size > MAX_FILE_BYTES) return 'File lớn hơn 1 GB. Hãy tải video ở chất lượng thấp hơn (ví dụ 480p hoặc 720p).';
  if (endSec <= startSec) return 'Điểm "Đến" phải sau điểm "Từ".';
  if (endSec > durationSec + 0.5) return 'Điểm "Đến" vượt quá độ dài video.';
  if (durationSec > MAX_SOURCE_SEC) return 'Video dài hơn 60 phút, máy có thể không đủ bộ nhớ để đọc. Hãy cắt video ngắn lại (chỉ giữ phần cần học) rồi chọn lại.';
  if (endSec - startSec > MAX_RANGE_SEC) return 'Mỗi bài chỉ lấy tối đa 15 phút. Hãy chọn đoạn ngắn hơn (có thể tạo nhiều bài từ một video).';
  return null;
}

export interface ImportDeps {
  decode?: typeof decodeSegment;
  saveVideo?: (v: StoredVideo) => Promise<void>;
  captureCover?: (file: Blob, atSec: number) => Promise<Blob | null>;
}

const QUOTA_MSG = 'Trình duyệt hết chỗ lưu. Hãy xoá bớt bài cũ hoặc bản ghi cũ (ở trang Thống kê) rồi thử lại.';
const DECODE_MSG = 'Không đọc được tiếng trong video này. File có thể bị hỏng, tải chưa xong, hoặc không có tiếng. Hãy thử tải lại video dạng mp4.';

function toImportError(e: unknown): ImportError {
  if (e instanceof ImportError) return e;
  if (e instanceof SpeechError) return new ImportError(speechErrorMessage(e));
  const name = (e as { name?: string })?.name;
  if (name === 'QuotaExceededError') return new ImportError(QUOTA_MSG);
  if (name === 'AbortError') return new ImportError('Đã huỷ.');
  return new ImportError('Có lỗi khi xử lý video: ' + String((e as Error)?.message ?? e));
}

/** Lưu video, tách lời đoạn [startSec, endSec], tạo bài nháp. Lỗi hoặc huỷ thì dọn sạch. Trả lessonId. */
export async function importVideo(
  file: File, startSec: number, endSec: number,
  onStage: (s: ImportStage) => void, signal: AbortSignal, deps: ImportDeps = {},
): Promise<string> {
  const decode = deps.decode ?? decodeSegment;
  const save = deps.saveVideo ?? dbSaveVideo;
  const capture = deps.captureCover ?? captureFrame;
  const lessonId = crypto.randomUUID();
  const videoId = crypto.randomUUID();
  const check = () => { if (signal.aborted) throw new ImportError('Đã huỷ.'); };
  const speech = getSpeechService();
  // Bấm "Huỷ" thì dừng ngay bộ nghe (tách lời có thể mất nhiều phút).
  const stop = () => speech.cancel?.();
  signal.addEventListener('abort', stop);
  markImporting(videoId);
  try {
    onStage('saving');
    await save({ id: videoId, blob: file, fileName: file.name, mimeType: file.type });
    check();
    onStage('extracting');
    let samples: Float32Array;
    try {
      samples = (await decode(file, startSec, endSec)).samples;
    } catch (e) {
      throw new ImportError(DECODE_MSG + ` (${(e as Error)?.name ?? 'lỗi'})`);
    }
    check();
    onStage('transcribing');
    const phrases = await speech.transcribe(encodeWav(samples, 16000), 'en-US');
    check();
    const sentences = phrasesToSentences(lessonId, phrases, startSec);
    if (sentences.length === 0) {
      throw new ImportError('Không nghe ra lời tiếng Anh nào trong đoạn này. Hãy kiểm tra video có tiếng nói và chọn đúng đoạn.');
    }
    const speakers = [...new Set(sentences.map((s) => s.speaker))].sort();
    const now = Date.now();
    const lesson: Lesson = {
      id: lessonId, title: file.name.replace(/\.[^.]+$/, ''), status: 'draft', createdAt: now, updatedAt: now,
      videoId, videoFileName: file.name, rangeStartSec: startSec, rangeEndSec: endSec,
      coverImage: await capture(file, startSec + 1).catch(() => null),
      speakerNames: Object.fromEntries(speakers.map((s) => [s, s])), locale: 'en-US', subtitleCover: DEFAULT_COVER,
    };
    check();
    await saveLesson(lesson);
    await replaceSentences(lessonId, sentences);
    onStage('done');
    return lessonId;
  } catch (e) {
    await deleteLesson(lessonId).catch(() => {});
    await deleteVideo(videoId).catch(() => {});
    throw signal.aborted ? new ImportError('Đã huỷ.') : toImportError(e);
  } finally {
    signal.removeEventListener('abort', stop);
    unmarkImporting(videoId);
  }
}

/** Chụp một khung hình làm ảnh bìa (JPEG). */
export function captureFrame(file: Blob, atSec: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = url;
    const done = (b: Blob | null) => { URL.revokeObjectURL(url); resolve(b); };
    video.onerror = () => done(null);
    video.onloadedmetadata = () => { video.currentTime = Math.min(atSec, Math.max(0, video.duration - 0.1)); };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      const scale = 320 / (video.videoWidth || 320);
      canvas.width = 320;
      canvas.height = Math.round((video.videoHeight || 180) * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return done(null);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => done(b), 'image/jpeg', 0.8);
    };
    setTimeout(() => done(null), 10_000);
  });
}
