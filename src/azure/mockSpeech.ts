import { SpeechError, type AssessmentResult, type RawPhrase, type SpeechErrorKind, type SpeechService } from './speechService';

export interface MockSpeechOptions {
  phrases?: RawPhrase[];
  transcribeError?: SpeechErrorKind;
  assess?: (referenceText: string) => AssessmentResult | SpeechError;
  checkKeyError?: SpeechErrorKind;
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
  return {
    async checkKey() {
      if (opts.checkKeyError) throw new SpeechError(opts.checkKeyError);
    },
    async transcribe() {
      if (opts.transcribeError) throw new SpeechError(opts.transcribeError);
      return opts.phrases ?? [];
    },
    async assess(_wav, referenceText) {
      const r = opts.assess ? opts.assess(referenceText) : fakeAssessment(referenceText, 90);
      if (r instanceof SpeechError) throw r;
      return r;
    },
  };
}
