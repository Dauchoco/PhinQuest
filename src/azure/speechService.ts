import type { Locale, ScoreComponents, WordScore } from '../db/schema';

export interface RawWord { text: string; startMs: number; endMs: number }
/** Thời gian tương đối với đầu file âm thanh gửi đi. */
export interface RawPhrase { speaker: number | null; startMs: number; endMs: number; text: string; words: RawWord[] }
export interface AssessmentResult { components: ScoreComponents; words: WordScore[]; raw: unknown }

export type SpeechErrorKind = 'bad-key' | 'quota' | 'network' | 'no-speech' | 'unknown';

export class SpeechError extends Error {
  kind: SpeechErrorKind;
  constructor(kind: SpeechErrorKind, detail?: string) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'SpeechError';
    this.kind = kind;
  }
}

export interface SpeechService {
  checkKey(key: string, region: string): Promise<void>;
  transcribe(wav: Blob, locale: Locale): Promise<RawPhrase[]>;
  assess(wav: Blob, referenceText: string, locale: Locale): Promise<AssessmentResult>;
}

declare global {
  interface Window { __speechServiceOverride?: SpeechService }
}

let real: SpeechService | null = null;
let realLoader: (() => Promise<SpeechService>) | null = null;

/** Đăng ký cách tạo bản thật (main.tsx gọi), để test không phải nạp Speech SDK. */
export function registerRealSpeechService(loader: () => Promise<SpeechService>): void {
  realLoader = loader;
}

/** Bản giả cho test nếu có, ngược lại bản Azure thật (nạp lười). */
export function getSpeechService(): SpeechService {
  if (typeof window !== 'undefined' && window.__speechServiceOverride) return window.__speechServiceOverride;
  const lazy = async (): Promise<SpeechService> => {
    if (!real) {
      if (!realLoader) throw new SpeechError('unknown', 'chưa đăng ký dịch vụ giọng nói');
      real = await realLoader();
    }
    return real;
  };
  return {
    checkKey: async (k, r) => (await lazy()).checkKey(k, r),
    transcribe: async (w, l) => (await lazy()).transcribe(w, l),
    assess: async (w, t, l) => (await lazy()).assess(w, t, l),
  };
}

const MESSAGES: Record<SpeechErrorKind, string> = {
  'bad-key': 'Khoá Azure không đúng hoặc đã bị đổi. Vào mục "Khoá Azure" để kiểm tra lại khoá và vùng.',
  quota: 'Đã dùng hết lượt miễn phí của Azure trong tháng này (hoặc đang dùng quá nhanh). Thử lại sau ít phút, hoặc xem phần "Gặp lỗi?" trong hướng dẫn.',
  network: 'Không kết nối được tới Azure. Kiểm tra mạng internet rồi thử lại.',
  'no-speech': 'Không nghe thấy tiếng nói nào. Hãy nói to và rõ hơn rồi thử lại.',
  unknown: 'Azure đang gặp lỗi không rõ nguyên nhân. Thử lại sau ít phút.',
};

export function speechErrorMessage(e: SpeechError): string {
  return MESSAGES[e.kind];
}
