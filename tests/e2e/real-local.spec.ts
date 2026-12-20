import { expect, test } from '@playwright/test';

/** Chạy mô hình Whisper thật (tải ~80 MB từ huggingface.co). Chỉ chạy khi E2E_REAL=1. */
test.skip(!process.env.E2E_REAL, 'chỉ chạy khi E2E_REAL=1');
test.skip(!!process.env.E2E_PREVIEW, 'trang thử local-harness chỉ có ở bản dev');
test.setTimeout(600_000);

test('bộ nghe trên máy: tách hội thoại đúng chữ và đúng người nói; chấm phân biệt nói đúng/sai', async ({ page }) => {
  await page.goto('/tests/e2e/local-harness.html');
  await page.waitForFunction(() => (window as any).libReady);
  const r = await page.evaluate(async () => {
    const lib = (window as any).lib;
    let progress = 0;
    await lib.speech.prepare((p: any) => { progress = p.totalBytes; });
    const video = await (await fetch('/tests/fixtures/speech/dialog-speech.mp4')).blob();
    const seg = await lib.decodeSegment(video, 0, 13.9);
    const phrases = await lib.speech.transcribe(lib.encodeWav(seg.samples, 16000), 'en-US');
    const assess = async (f: string) => {
      const wav = await (await fetch(`/tests/fixtures/speech/${f}.wav`)).blob();
      return lib.speech.assess(wav, 'Yes, I have a dog.', 'en-US');
    };
    return { progress, phrases, correct: await assess('kid-correct'), wrong: await assess('kid-wrong'), missing: await assess('kid-missing') };
  });
  // Giọng espeak qua nén AAC đôi khi bị nghe nhầm một từ ("have" → "am"): kiểm tra đúng số câu và gần đúng chữ.
  const expected = ['Do you have a pet?', 'Yes, I have a dog.', 'What is its name?', 'Its name is Max.', 'He is three years old.'];
  expect(r.phrases).toHaveLength(expected.length);
  const words = (t: string) => t.toLowerCase().replace(/[^a-z' ]/g, '').split(' ');
  const same = expected.reduce((n, t, i) => n + words(t).filter((w, k) => words(r.phrases[i].text)[k] === w).length, 0);
  const total = expected.reduce((n, t) => n + words(t).length, 0);
  expect(same / total).toBeGreaterThan(0.8);
  expect(r.phrases.map((p: any) => p.speaker)).toEqual([1, 2, 1, 2, 2]);
  expect(r.phrases[0].startMs).toBeGreaterThan(1300);
  expect(r.phrases[0].startMs).toBeLessThan(1900);
  const dog = (x: any) => x.words.find((w: any) => w.word === 'dog').accuracy;
  expect(dog(r.correct)).toBeGreaterThanOrEqual(80);
  expect(dog(r.wrong)).toBeLessThan(40);
  expect(r.missing.components.completeness).toBeLessThan(r.correct.components.completeness);
  console.log(JSON.stringify({ correct: r.correct.components, wrong: r.wrong.components, missing: r.missing.components, words: r.correct.words }));
});
