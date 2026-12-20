import { expect, test } from '@playwright/test';
import { audioState, completeSetup, countAttempts, importLesson, micFrom, mockSpeech, samplePhrases, trackAudio } from './helpers';

test.use(micFrom('tests/fixtures/tone.wav'));


test('chấm, tô màu tiến độ, đi hết bài rồi ôn câu chưa đạt', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases, assessScores: [90, 50, 90, 90] });
  await completeSetup(page);
  const id = await importLesson(page);
  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();

  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Do you have a pet?')).toBeVisible();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('5 sao')).toBeVisible();
  await expect(page.getByText('✔')).toBeVisible();
  await page.getByRole('button', { name: /Tiếp/ }).click();

  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('2 sao')).toBeVisible();
  await expect(page.getByTestId('dot-1')).toHaveAttribute('data-status', 'tried');
  await expect(page.getByTestId('dot-0')).toHaveAttribute('data-status', 'passed');
  expect(await page.locator('.kid').innerText()).not.toContain('%');

  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /Tiếp/ }).click();
    await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: /Xong/ }).click();
    await expect(page.getByLabel('5 sao')).toBeVisible();
  }
  await page.getByRole('button', { name: /Tiếp/ }).click();
  await expect(page.getByText(/học hết bài/)).toBeVisible();
  await page.getByRole('button', { name: 'Ôn lại câu chưa đạt' }).click();
  await expect(page.getByText('Yes, I have a dog.')).toBeVisible({ timeout: 15_000 });
  expect(await countAttempts(page)).toBe(4);

  // Đang ôn (chỉ 1 câu) mà bấm chấm câu 4 → phát đúng câu 4, không nhảy sang màn "học hết bài".
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('dot-3').click();
  await expect(page.getByText('Its name is Max.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/học hết bài/)).toHaveCount(0);
  await expect(page.getByText('Câu 4/4')).toBeVisible();
});

test('Azure hết hạn mức → chờ chấm, vẫn đi tiếp được, mẹ thấy thông báo', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases, assessScores: ['quota'] });
  await completeSetup(page);
  const id = await importLesson(page);
  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByText('Chưa chấm được, sẽ chấm sau')).toBeVisible();
  await expect(page.getByRole('button', { name: /Tiếp/ })).toBeEnabled();
  await page.goto('/#/me');
  await expect(page.getByText(/chưa chấm được/)).toBeVisible();
});

test('nói xong nghe lại giọng con; bấm Nói lại thì giọng con tắt ngay', async ({ page }) => {
  await trackAudio(page);
  await mockSpeech(page, { phrases: samplePhrases, assessScores: [90, 90] });
  await completeSetup(page);
  const id = await importLesson(page);
  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('5 sao')).toBeVisible();
  await page.getByRole('button', { name: /Nghe con nói/ }).click();
  await expect.poll(async () => (await audioState(page)).playing).toBe(1);
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.getByRole('button', { name: /Nói lại/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible();
  expect((await audioState(page)).playing).toBe(0);
});
