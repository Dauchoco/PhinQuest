import { expect, test } from '@playwright/test';
import { completeSetup, countAttempts, importLesson, micFrom, mockSpeech, samplePhrases } from './helpers';

test.use(micFrom('tests/fixtures/silence.wav'));

test('bấm Xong mà không nói → nhắc nói lại, không lưu lượt thử', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  const id = await importLesson(page);
  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByText('Con chưa nói gì, thử lại nhé!')).toBeVisible();
  expect(await countAttempts(page)).toBe(0);
});
