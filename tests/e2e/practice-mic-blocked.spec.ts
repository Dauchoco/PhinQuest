import { expect, test } from '@playwright/test';
import { completeSetup, importLesson, micFrom, mockSpeech, samplePhrases } from './helpers';

test.use(micFrom(null, false));

test('báo micro chưa bật', async ({ page, context }) => {
  await context.clearPermissions();
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  const id = await importLesson(page);
  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText(/Micro chưa bật/)).toBeVisible({ timeout: 15_000 });
});
