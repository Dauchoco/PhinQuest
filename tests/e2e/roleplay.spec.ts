import { expect, test } from '@playwright/test';
import { audioState, completeSetup, importLesson, micFrom, mockSpeech, readDb, samplePhrases, trackAudio } from './helpers';

test.use(micFrom('tests/fixtures/tone.wav'));

test('thư viện ẩn bài nháp; nhập vai B: video nói câu A rồi dừng, bé nói, Tiếp tục thì A nói tiếp', async ({ page }) => {
  await trackAudio(page);
  await mockSpeech(page, { phrases: samplePhrases, assessScores: [90] });
  await completeSetup(page);
  const id = await importLesson(page);
  await importLesson(page, '0:02', '0:12', false); // bài nháp, bé không được thấy

  await page.goto('/#/');
  const cards = page.locator('.lesson-card');
  await expect(cards).toHaveCount(1);
  await cards.first().click();
  await page.getByRole('button', { name: /Nhập vai/ }).click();
  await page.getByRole('button', { name: /Bắt đầu nhập vai/ }).click();
  await page.waitForURL(new RegExp(`#/hoc/${id}/nhap-vai/B`));

  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Yes, I have a dog.')).toBeVisible();
  const paused = await page.locator('video').evaluate((v: HTMLVideoElement) => ({ paused: v.paused, t: v.currentTime }));
  expect(paused.paused).toBe(true);
  expect(paused.t).toBeGreaterThan(3.5); // hết câu A1 (2,0 s → 4,0 s trong video)
  expect(paused.t).toBeLessThan(4.6);

  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('5 sao')).toBeVisible();
  await page.getByRole('button', { name: /Nghe con nói/ }).click();
  await expect.poll(async () => (await audioState(page)).played).toBe(1);
  await page.getByRole('button', { name: 'Tiếp tục ▶' }).click();
  expect((await audioState(page)).playing).toBe(0);
  await expect(page.getByText(/đang nói/)).toBeVisible();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('“What is its name?”')).toBeVisible();
  await expect(page.getByText('Its name is Max.')).toBeVisible();

  const attempts = await readDb<any[]>(page, 'attempts');
  expect(attempts).toHaveLength(1);
  expect(attempts[0].mode).toBe('roleplay');
});
