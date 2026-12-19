import { expect, test } from '@playwright/test';

test('decodeSegment cắt đúng 3 giây ở 16 kHz', async ({ page }) => {
  await page.goto('/tests/e2e/harness.html');
  await page.waitForFunction(() => (window as any).libReady);
  const result = await page.evaluate(async () => {
    const blob = await (await fetch('/tests/fixtures/dialog.mp4')).blob();
    const r = await (window as any).lib.decodeSegment(blob, 5, 8);
    return { length: r.samples.length, sampleRate: r.sampleRate };
  });
  expect(result.sampleRate).toBe(16000);
  expect(result.length).toBeGreaterThan(48000 * 0.99);
  expect(result.length).toBeLessThan(48000 * 1.01);
});
