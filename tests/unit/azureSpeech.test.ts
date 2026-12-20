import { describe, expect, it } from 'vitest';
import { classifyHttpError, parseAssessment } from '../../src/azure/azureSpeech';
import { SpeechError, speechErrorMessage } from '../../src/azure/speechService';
import sample from '../fixtures/assess-sample.json';

describe('parseAssessment', () => {
  it('đọc đủ bốn điểm và từng từ (en-US)', () => {
    const r = parseAssessment(sample, 'en-US');
    expect(r.components).toEqual({ accuracy: 82, completeness: 75, fluency: 64, prosody: 58 });
    expect(r.words).toHaveLength(4);
    expect(r.words[2]).toEqual({ word: 'is', accuracy: 0, errorType: 'Omission' });
    expect(r.raw).toBe(sample);
  });
  it('en-GB thì không dùng điểm ngữ điệu', () => {
    expect(parseAssessment(sample, 'en-GB').components.prosody).toBeNull();
  });
  it('kết quả không có NBest → lỗi no-speech', () => {
    expect(() => parseAssessment({ RecognitionStatus: 'NoMatch' }, 'en-US')).toThrowError(SpeechError);
    try { parseAssessment({ RecognitionStatus: 'NoMatch' }, 'en-US'); } catch (e) { expect((e as SpeechError).kind).toBe('no-speech'); }
  });
});

describe('classifyHttpError', () => {
  it('401 là khoá sai', () => expect(classifyHttpError(401, '')).toBe('bad-key'));
  it('403 có chữ quota là hết hạn mức', () => expect(classifyHttpError(403, 'Out of call volume quota')).toBe('quota'));
  it('403 thường là khoá sai', () => expect(classifyHttpError(403, 'Access denied')).toBe('bad-key'));
  it('429 là hết hạn mức', () => expect(classifyHttpError(429, '')).toBe('quota'));
  it('500 là lỗi khác', () => expect(classifyHttpError(500, '')).toBe('unknown'));
});

describe('speechErrorMessage', () => {
  it('có câu tiếng Việt cho mọi loại lỗi', () => {
    for (const k of ['bad-key', 'quota', 'network', 'no-speech', 'model', 'unknown'] as const) {
      expect(speechErrorMessage(new SpeechError(k)).length).toBeGreaterThan(10);
    }
    expect(speechErrorMessage(new SpeechError('bad-key'))).toContain('Khoá');
  });
});
