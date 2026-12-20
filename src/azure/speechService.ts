import type { Locale, ScoreComponents, WordScore } from '../db/schema';

export interface RawWord { text: string; startMs: number; endMs: number }
/** Thời gian tương đối với đầu file âm thanh gửi đi. */
export interface RawPhrase { speaker: number | null; startMs: number; endMs: number; text: string; words: RawWord[] }
export interface AssessmentResult { components: ScoreComponents; words: WordScore[]; raw: unknown }

export type SpeechErrorKind = 'bad-key' | 'quota' | 'network' | 'no-speech' | 'model' | 'unknown';

export class SpeechError extends Error {
  kind: SpeechErrorKind;
  constructor(kind: SpeechErrorKind, detail?: string) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'SpeechError';
    this.kind = kind;
  }
}

export interface LoadProgress { loadedBytes: number; totalBytes: number }

export interface SpeechService {
  checkKey(key: string, region: string): Promise<void>;
  transcribe(wav: Blob, locale: Locale): Promise<RawPhrase[]>;
  assess(wav: Blob, referenceText: string, locale: Locale): Promise<AssessmentResult>;
  /** Tải sẵn bộ nghe giọng nói (chỉ bộ chấm trên máy cần). */
  prepare?(onProgress?: (p: LoadProgress) => void): Promise<void>;
  /** Dừng ngay việc đang làm (tải, tách lời); việc đó bị huỷ với lỗi AbortError. */
  cancel?(): void;
}

/** 'local': nghe và chấm ngay trên máy (mặc định). 'azure': dùng Azure Speech (cần khoá). */
export type EngineName = 'local' | 'azure';

declare global {
  interface Window { __speechServiceOverride?: SpeechService }
}

const loaders: Partial<Record<EngineName, () => Promise<SpeechService>>> = {};
const instances: Partial<Record<EngineName, Promise<SpeechService>>> = {};
let active: EngineName = 'local';

/** main.tsx đăng ký cách tạo từng bộ chấm (nạp lười), để test không phải nạp mô hình hay SDK. */
export function registerSpeechEngine(name: EngineName, loader: () => Promise<SpeechService>): void {
  loaders[name] = loader;
  delete instances[name];
}

/** Bộ chấm đang dùng (theo cài đặt của phụ huynh). */
export function setActiveEngine(name: EngineName): void {
  active = name;
}
export function getActiveEngine(): EngineName {
  return active;
}

function load(name: EngineName): Promise<SpeechService> {
  if (!instances[name]) {
    const loader = loaders[name];
    if (!loader) return Promise.reject(new SpeechError('unknown', `chưa đăng ký bộ chấm ${name}`));
    instances[name] = loader().catch((e) => { delete instances[name]; throw e; });
  }
  return instances[name]!;
}

/** Bản giả cho test nếu có; không thì bộ chấm được chỉ định, hoặc bộ chấm đang dùng. */
export function getSpeechService(name?: EngineName): SpeechService {
  if (typeof window !== 'undefined' && window.__speechServiceOverride) return window.__speechServiceOverride;
  const lazy = () => load(name ?? active);
  return {
    checkKey: async (k, r) => (await lazy()).checkKey(k, r),
    transcribe: async (w, l) => (await lazy()).transcribe(w, l),
    assess: async (w, t, l) => (await lazy()).assess(w, t, l),
    prepare: async (cb) => { const s = await lazy(); await s.prepare?.(cb); },
    cancel: () => { void instances[name ?? active]?.then((s) => s.cancel?.(), () => {}); },
  };
}

const MESSAGES: Record<SpeechErrorKind, string> = {
  'bad-key': 'Khoá Azure không đúng hoặc đã bị đổi. Vào mục "Azure (tuỳ chọn)" để kiểm tra lại khoá và vùng.',
  quota: 'Đã dùng hết lượt miễn phí của Azure trong tháng này (hoặc đang dùng quá nhanh). Thử lại sau ít phút, hoặc xem phần "Gặp lỗi?" trong hướng dẫn.',
  network: 'Không kết nối được mạng. Kiểm tra mạng internet rồi thử lại.',
  model: 'Chưa tải được bộ nghe giọng nói. Kiểm tra mạng internet rồi thử lại (bộ nghe chỉ phải tải một lần).',
  'no-speech': 'Không nghe thấy tiếng nói nào. Hãy nói to và rõ hơn rồi thử lại.',
  unknown: 'Bộ chấm đang gặp lỗi không rõ nguyên nhân. Thử lại sau ít phút; nếu vẫn lỗi, tải lại trang.',
};

export function speechErrorMessage(e: SpeechError): string {
  return MESSAGES[e.kind];
}
