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

test('decodeAll đọc cả file ở 16 kHz mono', async ({ page }) => {
  await page.goto('/tests/e2e/harness.html');
  await page.waitForFunction(() => (window as any).libReady);
  const n = await page.evaluate(async () => {
    const blob = await (await fetch('/tests/fixtures/dialog.mp4')).blob();
    return (await (window as any).lib.decodeAll(blob)).length;
  });
  expect(n).toBeGreaterThan(20 * 16000 * 0.98);
  expect(n).toBeLessThan(20 * 16000 * 1.02);
});
