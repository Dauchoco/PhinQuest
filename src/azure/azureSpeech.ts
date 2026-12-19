import type { Locale } from '../db/schema';
import { getSettings } from '../db/db';
import {
  SpeechError, type AssessmentResult, type RawPhrase, type SpeechErrorKind, type SpeechService,
} from './speechService';

/** Phiên bản API fast transcription (kiểm tra lại ở Task 1). */
export const FAST_TRANSCRIPTION_API_VERSION = '2024-11-15';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** JSON của fast transcription → RawPhrase[] */
export function parseFastTranscription(json: unknown): RawPhrase[] {
  const phrases = (json as { phrases?: unknown[] })?.phrases ?? [];
  return phrases.map((p) => {
    const ph = p as Record<string, unknown>;
    const start = num(ph.offsetMilliseconds);
    const words = ((ph.words as Record<string, unknown>[] | undefined) ?? []).map((w) => {
      const ws = num(w.offsetMilliseconds);
      return { text: String(w.text ?? ''), startMs: ws, endMs: ws + num(w.durationMilliseconds) };
    });
    return {
      speaker: typeof ph.speaker === 'number' ? ph.speaker : null,
      startMs: start,
      endMs: start + num(ph.durationMilliseconds),
      text: String(ph.text ?? ''),
      words,
    };
  });
}

/** JSON chi tiết của Pronunciation Assessment → điểm. Prosody chỉ dùng khi en-US. */
export function parseAssessment(json: unknown, locale: Locale): AssessmentResult {
  const best = (json as { NBest?: Record<string, unknown>[] })?.NBest?.[0];
  if (!best) throw new SpeechError('no-speech');
  const pa = (best.PronunciationAssessment ?? {}) as Record<string, unknown>;
  const words = ((best.Words as Record<string, unknown>[] | undefined) ?? []).map((w) => {
    const wpa = (w.PronunciationAssessment ?? {}) as Record<string, unknown>;
    return { word: String(w.Word ?? ''), accuracy: num(wpa.AccuracyScore), errorType: String(wpa.ErrorType ?? 'None') };
  });
  return {
    components: {
      accuracy: num(pa.AccuracyScore),
      completeness: num(pa.CompletenessScore),
      fluency: num(pa.FluencyScore),
      prosody: locale === 'en-US' && typeof pa.ProsodyScore === 'number' ? pa.ProsodyScore : null,
    },
    words,
    raw: json,
  };
}

export function classifyHttpError(status: number, body: string): SpeechErrorKind {
  if (status === 429) return 'quota';
  if (status === 403 && /quota|limit|exceed/i.test(body)) return 'quota';
  if (status === 401 || status === 403) return 'bad-key';
  return 'unknown';
}

async function httpFail(res: Response): Promise<never> {
  const body = await res.text().catch(() => '');
  throw new SpeechError(classifyHttpError(res.status, body), `${res.status} ${body.slice(0, 200)}`);
}

function fetchOrNetwork(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, init).catch((e) => {
    throw new SpeechError('network', String(e));
  });
}

async function credentials(): Promise<{ key: string; region: string }> {
  const s = await getSettings();
  if (!s.azureKey || !s.azureRegion) throw new SpeechError('bad-key', 'chưa có khoá');
  return { key: s.azureKey, region: s.azureRegion };
}

/** Bản thật: fast transcription qua fetch; chấm phát âm qua Speech SDK (nạp lười). */
export function createAzureSpeech(): SpeechService {
  return {
    async checkKey(key, region) {
      const res = await fetchOrNetwork(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
        method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': key },
      });
      if (!res.ok) await httpFail(res);
    },

    async transcribe(wav, locale) {
      const { key, region } = await credentials();
      const form = new FormData();
      form.append('audio', wav, 'audio.wav');
      form.append('definition', JSON.stringify({
        locales: [locale], diarization: { enabled: true, maxSpeakers: 2 },
      }));
      const res = await fetchOrNetwork(
        `https://${region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=${FAST_TRANSCRIPTION_API_VERSION}`,
        { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': key }, body: form },
      );
      if (!res.ok) await httpFail(res);
      return parseFastTranscription(await res.json());
    },

    async assess(wav, referenceText, locale) {
      const { key, region } = await credentials();
      const sdk = await import('microsoft-cognitiveservices-speech-sdk');
      const speechConfig = sdk.SpeechConfig.fromSubscription(key, region);
      speechConfig.speechRecognitionLanguage = locale;
      const format = sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1);
      const stream = sdk.AudioInputStream.createPushStream(format);
      stream.write((await wav.arrayBuffer()).slice(44));
      stream.close();
      const recognizer = new sdk.SpeechRecognizer(speechConfig, sdk.AudioConfig.fromStreamInput(stream));
      const pa = new sdk.PronunciationAssessmentConfig(
        referenceText, sdk.PronunciationAssessmentGradingSystem.HundredMark,
        sdk.PronunciationAssessmentGranularity.Phoneme, true,
      );
      if (locale === 'en-US') pa.enableProsodyAssessment = true;
      pa.applyTo(recognizer);
      try {
        const result = await new Promise<import('microsoft-cognitiveservices-speech-sdk').SpeechRecognitionResult>(
          (resolve, reject) => recognizer.recognizeOnceAsync(resolve, reject),
        );
        if (result.reason === sdk.ResultReason.RecognizedSpeech) {
          return parseAssessment(JSON.parse(result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult)), locale);
        }
        if (result.reason === sdk.ResultReason.NoMatch) throw new SpeechError('no-speech');
        const c = sdk.CancellationDetails.fromResult(result);
        const code = c.ErrorCode;
        if (code === sdk.CancellationErrorCode.AuthenticationFailure || code === sdk.CancellationErrorCode.Forbidden) {
          throw new SpeechError(/quota/i.test(c.errorDetails) ? 'quota' : 'bad-key', c.errorDetails);
        }
        if (code === sdk.CancellationErrorCode.TooManyRequests) throw new SpeechError('quota', c.errorDetails);
        if (code === sdk.CancellationErrorCode.ConnectionFailure || code === sdk.CancellationErrorCode.ServiceTimeout) {
          throw new SpeechError('network', c.errorDetails);
        }
        throw new SpeechError('unknown', c.errorDetails);
      } catch (e) {
        if (e instanceof SpeechError) throw e;
        throw new SpeechError('network', String(e));
      } finally {
        recognizer.close();
      }
    },
  };
}
