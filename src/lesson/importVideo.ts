import type { Lesson, StoredVideo } from '../db/schema';
import { deleteLesson, deleteVideo, findSameVideo, listLessons, replaceSentences, saveLesson, saveVideo as dbSaveVideo } from '../db/db';
import { decodeAll as realDecodeAll, decodeSegment } from '../audio/decode';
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

const NOT_VIDEO_MSG = 'File này không phải video. Hãy chọn file video (ví dụ .mp4).';
const TOO_BIG_MSG = 'File lớn hơn 1 GB. Hãy tải video ở chất lượng thấp hơn (ví dụ 480p hoặc 720p).';
function validateFile(file: { size: number; type: string }): string | null {
  if (!file.type.startsWith('video/')) return NOT_VIDEO_MSG;
  if (file.size > MAX_FILE_BYTES) return TOO_BIG_MSG;
  return null;
}

/** Kiểm tra cả file trước khi cắt: đúng là video, không quá 1 GB, không dài quá 60 phút. */
export function validateSource(file: { size: number; type: string }, durationSec: number): string | null {
  const bad = validateFile(file);
  if (bad) return bad;
  if (durationSec > MAX_SOURCE_SEC) return 'Video dài hơn 60 phút, máy có thể không đủ bộ nhớ để đọc. Hãy cắt video ngắn lại (chỉ giữ phần cần học) rồi chọn lại.';
  return null;
}

export function validateImport(
  file: { size: number; type: string }, startSec: number, endSec: number, durationSec: number,
): string | null {
  const bad = validateSource(file, durationSec);
  if (bad) return bad;
  if (endSec <= startSec) return 'Điểm "Đến" phải sau điểm "Từ".';
  if (endSec > durationSec + 0.5) return 'Điểm "Đến" vượt quá độ dài video.';
  if (endSec - startSec > MAX_RANGE_SEC) return 'Mỗi bài chỉ lấy tối đa 15 phút. Hãy chọn đoạn ngắn hơn (có thể tạo nhiều bài từ một video).';
  return null;
}

export interface ImportDeps {
  decode?: typeof decodeSegment;
  /** Đọc tiếng cả file (importSegments dùng một lần cho mọi đoạn). */
  decodeAll?: (file: Blob) => Promise<Float32Array>;
  saveVideo?: (v: StoredVideo) => Promise<void>;
  captureCover?: (file: Blob, atSec: number) => Promise<Blob | null>;
  /** Tên bài; mặc định là tên file bỏ đuôi. */
  title?: string;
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
  // Nhiều bài từ cùng một file video thì dùng chung một bản đã lưu.
  const sameVideo = await findSameVideo({ fileName: file.name, size: file.size, lastModified: file.lastModified }).catch(() => undefined);
  const videoId = sameVideo ?? crypto.randomUUID();
  const check = () => { if (signal.aborted) throw new ImportError('Đã huỷ.'); };
  const speech = getSpeechService();
  // Bấm "Huỷ" thì dừng ngay bộ nghe (tách lời có thể mất nhiều phút).
  const stop = () => speech.cancel?.();
  signal.addEventListener('abort', stop);
  markImporting(videoId);
  try {
    onStage('saving');
    if (!sameVideo) await save(videoRecord(videoId, file));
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
      id: lessonId, title: deps.title ?? file.name.replace(/\.[^.]+$/, ''), status: 'draft', createdAt: now, updatedAt: now,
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
    if (!sameVideo) await deleteVideo(videoId).catch(() => {});
    throw signal.aborted ? new ImportError('Đã huỷ.') : toImportError(e);
  } finally {
    signal.removeEventListener('abort', stop);
    unmarkImporting(videoId);
  }
}

export interface SegmentJob { start: number; end: number; title: string }
export interface SegmentResult { title: string; lessonId: string | null; error: string | null }

/**
 * Tạo lần lượt mỗi đoạn một bài nháp từ cùng một file (video chỉ lưu một lần).
 * Một đoạn lỗi thì ghi lại rồi làm tiếp. Huỷ thì ném ImportError('Đã huỷ.') có `partial` là các bài đã xong (được giữ);
 * bài đang làm bị dọn.
 */
export async function importSegments(
  file: File, jobs: SegmentJob[], onProgress: (i: number, stage: ImportStage) => void,
  signal: AbortSignal, deps: ImportDeps = {},
): Promise<SegmentResult[]> {
  const out: SegmentResult[] = [];
  // Đọc tiếng cả file một lần rồi cắt từng phần: nhanh hơn và không giải mã lại file lớn cho mỗi đoạn.
  let all: Promise<Float32Array> | null = null;
  const decode = deps.decode ?? (async (f: Blob, start: number, end: number) => {
    all ??= (deps.decodeAll ?? realDecodeAll)(f);
    const samples = await all;
    return { samples: samples.subarray(Math.floor(start * 16000), Math.min(samples.length, Math.floor(end * 16000))), sampleRate: 16000 as const };
  });
  const cancelled = () => Object.assign(new ImportError('Đã huỷ.'), { partial: out });
  for (let i = 0; i < jobs.length; i++) {
    if (signal.aborted) throw cancelled();
    const j = jobs[i];
    try {
      const id = await importVideo(file, j.start, j.end, (st) => onProgress(i, st), signal, { ...deps, decode, title: j.title });
      out.push({ title: j.title, lessonId: id, error: null });
    } catch (e) {
      if (signal.aborted) throw cancelled();
      out.push({ title: j.title, lessonId: null, error: (e as Error).message });
    }
  }
  return out;
}

function videoRecord(id: string, file: File): StoredVideo {
  return { id, blob: file, fileName: file.name, mimeType: file.type, size: file.size, lastModified: file.lastModified };
}

/**
 * Chọn lại file video cho một bài (trang sửa bài). Kiểm tra file, báo lỗi tiếng Việt,
 * xoá bản video cũ nếu không bài nào khác dùng. Trả bài đã cập nhật.
 */
export async function replaceLessonVideo(lesson: Lesson, file: File, save = dbSaveVideo): Promise<Lesson> {
  const bad = validateFile(file);
  if (bad) throw new ImportError(bad);
  const same = await findSameVideo({ fileName: file.name, size: file.size, lastModified: file.lastModified });
  const id = same ?? crypto.randomUUID();
  try {
    if (!same) await save(videoRecord(id, file));
    const next: Lesson = { ...lesson, videoId: id, videoFileName: file.name, updatedAt: Date.now() };
    await saveLesson(next);
    const old = lesson.videoId;
    if (old && old !== id && !(await listLessons()).some((l) => l.id !== lesson.id && l.videoId === old)) await deleteVideo(old);
    return next;
  } catch (e) {
    if (!same) await deleteVideo(id).catch(() => {});
    throw toImportError(e);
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
