import { expect, test } from '@playwright/test';
import { completeSetup, importLesson, mockSpeech, readDb, samplePhrases } from './helpers';

test('che phụ đề: kéo ô lên, lưu, mở lại vẫn đúng chỗ', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  const id = await importLesson(page, '0:02', '0:12', false);
  await page.getByLabel(/Che phụ đề/).check();
  const box = page.getByTestId('subtitle-cover');
  await expect(box).toBeVisible();
  const wrap = await page.locator('.player-wrap').boundingBox();
  const b = await box.boundingBox();
  await page.mouse.move(b!.x + b!.width / 2, b!.y + b!.height / 2);
  await page.mouse.down();
  await page.mouse.move(b!.x + b!.width / 2, b!.y + b!.height / 2 - wrap!.height * 0.3, { steps: 5 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Lưu bài' }).first().click();
  await page.waitForURL(/#\/me$/);
  const lesson = await readDb(page, 'lessons', id);
  expect(lesson.subtitleCover.enabled).toBe(true);
  expect(lesson.subtitleCover.y).toBeGreaterThan(0.8 - 0.3 - 0.01);
  expect(lesson.subtitleCover.y).toBeLessThan(0.8 - 0.3 + 0.01);
  await page.goto(`/#/me/bai/${id}`);
  // Đợi video nạp xong (khung video đủ cao) rồi mới đo.
  await expect.poll(async () => {
    const w = await page.locator('.player-wrap').boundingBox();
    const again = await page.getByTestId('subtitle-cover').boundingBox();
    return Math.abs((again!.y - w!.y) / w!.height - lesson.subtitleCover.y);
  }).toBeLessThan(0.01);
});

test('nghe thử câu 1 dừng đúng cuối câu', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  await importLesson(page, '0:02', '0:12', false);
  await page.getByRole('button', { name: 'Nghe thử câu 1' }).click();
  await page.waitForFunction(() => {
    const v = document.querySelector('video') as HTMLVideoElement;
    return v && v.paused && v.currentTime > 3;
  }, null, { timeout: 10_000 });
  const t = await page.evaluate(() => (document.querySelector('video') as HTMLVideoElement).currentTime);
  // câu 1: 2.0 → 3.8 giây
  expect(t).toBeGreaterThan(3.8 - 0.15);
  expect(t).toBeLessThan(3.8 + 0.15);
});

test('kéo ô che hai lần: mỗi lần kéo là một bước Ctrl+Z', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  await importLesson(page, '0:02', '0:12', false);
  await page.getByLabel(/Che phụ đề/).check();
  const box = page.getByTestId('subtitle-cover');
  await expect(box).toBeVisible();
  const relY = async () => {
    const w = (await page.locator('.player-wrap').boundingBox())!;
    const b = (await box.boundingBox())!;
    return Math.round(((b.y - w.y) / w.height) * 100) / 100;
  };
  await expect.poll(relY).toBe(0.8);
  const dragUp = async (frac: number) => {
    const w = (await page.locator('.player-wrap').boundingBox())!;
    const b = (await box.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - w.height * frac, { steps: 5 });
    await page.mouse.up();
  };
  await dragUp(0.2);
  await expect.poll(relY).toBe(0.6);
  await dragUp(0.2);
  await expect.poll(relY).toBe(0.4);
  await page.keyboard.press('Control+z');
  await expect.poll(relY).toBe(0.6);
  await page.keyboard.press('Control+z');
  await expect.poll(relY).toBe(0.8);
  await page.keyboard.press('Control+z'); // bật "Che phụ đề" cũng là một bước
  await expect(box).toBeHidden();
  await page.keyboard.press('Control+y');
  await expect(box).toBeVisible();
});

test('vừa gõ tên bài rồi kéo ô che: Ctrl+Z hoàn tác ô che, không phải chữ trong ô', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  await importLesson(page, '0:02', '0:12', false);
  await page.getByLabel(/Che phụ đề/).check();
  const title = page.getByLabel('Tên bài');
  await title.pressSequentially('!!');
  const box = page.getByTestId('subtitle-cover');
  const w = (await page.locator('.player-wrap').boundingBox())!;
  const b = (await box.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - w.height * 0.2, { steps: 5 });
  await page.mouse.up();
  const before = await title.inputValue();
  await page.keyboard.press('Control+z');
  await expect(title).toHaveValue(before); // chữ trong ô giữ nguyên
  const b2 = (await box.boundingBox())!;
  expect(Math.round(((b2.y - w.y) / w.height) * 100)).toBe(80); // ô che về chỗ cũ
});
