import { afterEach, describe, expect, it } from 'vitest';
import { getSpeechService, registerSpeechEngine, setActiveEngine, SpeechError, speechErrorMessage, type SpeechService } from '../../src/azure/speechService';
import { fakeAssessment } from '../../src/azure/mockSpeech';

function fake(name: string): SpeechService {
  return {
    checkKey: async () => {},
    transcribe: async () => [{ speaker: null, startMs: 0, endMs: 1, text: name, words: [] }],
    assess: async (_w, ref) => ({ ...fakeAssessment(ref, 50), raw: name }),
  };
}

afterEach(() => { setActiveEngine('local'); delete window.__speechServiceOverride; });

describe('chọn bộ chấm', () => {
  registerSpeechEngine('local', async () => fake('local'));
  registerSpeechEngine('azure', async () => fake('azure'));
  const wav = new Blob(['x']);

  it('mặc định chấm trên máy', async () => {
    expect((await getSpeechService().assess(wav, 'hi', 'en-US')).raw).toBe('local');
  });
  it('bật Azure thì dùng Azure; gọi đích danh thì theo tên', async () => {
    setActiveEngine('azure');
    expect((await getSpeechService().assess(wav, 'hi', 'en-US')).raw).toBe('azure');
    expect((await getSpeechService('local').transcribe(wav, 'en-US'))[0].text).toBe('local');
  });
  it('bản giả cho test luôn được ưu tiên', async () => {
    window.__speechServiceOverride = fake('mock');
    expect((await getSpeechService().assess(wav, 'hi', 'en-US')).raw).toBe('mock');
  });
  it('lỗi tải bộ nghe giọng nói có câu tiếng Việt riêng', () => {
    expect(speechErrorMessage(new SpeechError('model'))).toMatch(/bộ nghe giọng nói/);
  });
});
