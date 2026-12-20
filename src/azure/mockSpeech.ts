import { SpeechError, type AssessmentResult, type RawPhrase, type SpeechErrorKind, type SpeechService } from './speechService';

export interface MockSpeechOptions {
  phrases?: RawPhrase[];
  transcribeError?: SpeechErrorKind;
  assess?: (referenceText: string) => AssessmentResult | SpeechError;
  checkKeyError?: SpeechErrorKind;
  /** Dùng được trong test trình duyệt: điểm (hoặc lỗi) lần lượt cho mỗi lần chấm; hết thì lặp lại phần tử cuối. */
  assessScores?: (number | SpeechErrorKind)[];
  /** Độ trễ giả lập (ms). */
  delayMs?: number;
  /** Lỗi khi tải bộ nghe giọng nói (giả). */
  prepareError?: SpeechErrorKind;
}

declare global {
  interface Window { __mockSpeechConfig?: MockSpeechOptions }
}

/** Điểm mặc định: mọi từ đúng, các thành phần bằng `score`. */
export function fakeAssessment(referenceText: string, score: number): AssessmentResult {
  const words = referenceText.split(/\s+/).filter(Boolean).map((w) => ({
    word: w.replace(/[^\p{L}\p{N}']/gu, '').toLowerCase(), accuracy: score, errorType: 'None',
  }));
  return { components: { accuracy: score, completeness: score, fluency: score, prosody: score }, words, raw: { mock: true } };
}

/** Bản giả cho test (dùng được cả trong trình duyệt qua window.__speechServiceOverride). */
export function createMockSpeech(opts: MockSpeechOptions = {}): SpeechService {
  let calls = 0;
  const wait = () => new Promise((r) => setTimeout(r, opts.delayMs ?? 0));
  return {
    async checkKey() {
      if (opts.checkKeyError) throw new SpeechError(opts.checkKeyError);
    },
    async prepare(onProgress) {
      const total = 80_000_000;
      for (const f of [0.25, 0.6, 1]) {
        await new Promise((r) => setTimeout(r, opts.delayMs ?? 30));
        if (opts.prepareError && f > 0.5) throw new SpeechError(opts.prepareError);
        onProgress?.({ loadedBytes: total * f, totalBytes: total });
      }
    },
    async transcribe() {
      await wait();
      if (opts.transcribeError) throw new SpeechError(opts.transcribeError);
      return opts.phrases ?? [];
    },
    async assess(_wav, referenceText) {
      await wait();
      let r: AssessmentResult | SpeechError;
      if (opts.assess) r = opts.assess(referenceText);
      else if (opts.assessScores?.length) {
        const v = opts.assessScores[Math.min(calls, opts.assessScores.length - 1)];
        r = typeof v === 'number' ? fakeAssessment(referenceText, v) : new SpeechError(v);
      } else r = fakeAssessment(referenceText, 90);
      calls++;
      if (r instanceof SpeechError) throw r;
      return r;
    },
  };
}
