import { expect, test } from '@playwright/test';
import { micFrom, readDb } from './helpers';

/** Đi qua giao diện với bộ nghe thật (tải ~80 MB). Chỉ chạy khi E2E_REAL=1; nên chạy cùng E2E_PREVIEW=1 để thử bản build. */
test.skip(!process.env.E2E_REAL, 'chỉ chạy khi E2E_REAL=1');
test.setTimeout(600_000);
test.use(micFrom('tests/fixtures/tone.wav'));

test('thiết lập tải bộ nghe thật, rồi thêm bài tách đúng 5 câu', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => failed.push(`lỗi ${r.url()}`));
  const progress: number[] = [];
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByRole('button', { name: 'Tải bộ nghe giọng nói' }).click();
  const bar = page.getByRole('progressbar');
  while (!(await page.getByText('Đã tải xong').isVisible())) {
    const v = await bar.getAttribute('aria-valuenow').catch(() => null);
    if (v !== null) progress.push(Number(v));
    await page.waitForTimeout(100);
  }
  for (let i = 1; i < progress.length; i++) expect(progress[i]).toBeGreaterThanOrEqual(progress[i - 1]);
  await page.getByRole('button', { name: /Nói thử/ }).click();
  await page.getByRole('button', { name: 'Nghe rõ, tiếp tục' }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Cho phép giữ dữ liệu' }).click();
  await page.getByRole('button', { name: /Xong! Thêm bài đầu tiên/ }).click();

  await page.getByTestId('video-file').setInputFiles('tests/fixtures/speech/dialog-speech.mp4');
  await expect(page.getByLabel('Đến (phút:giây)')).not.toHaveValue('0:00');
  await page.getByRole('button', { name: 'Bắt đầu tách lời' }).click();
  await page.waitForURL(/#\/me\/bai\//, { timeout: 300_000 });
  const sentences = (await readDb<{ order: number; speaker: string; text: string }[]>(page, 'sentences'))
    .sort((a, b) => a.order - b.order);
  expect(sentences).toHaveLength(5);
  expect(sentences.map((s) => s.speaker)).toEqual(['A', 'B', 'A', 'B', 'B']);
  expect(failed).toEqual([]);
});

test('bấm Huỷ khi máy đang nghe video thì dừng ngay', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByRole('button', { name: 'Tải bộ nghe giọng nói' }).click();
  await expect(page.getByText('Đã tải xong')).toBeVisible({ timeout: 300_000 });
  await page.getByRole('button', { name: /Nói thử/ }).click();
  await page.getByRole('button', { name: 'Nghe rõ, tiếp tục' }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Cho phép giữ dữ liệu' }).click();
  await page.getByRole('button', { name: /Xong! Thêm bài đầu tiên/ }).click();
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/speech/dialog-speech.mp4');
  await expect(page.getByLabel('Đến (phút:giây)')).not.toHaveValue('0:00');
  await page.getByRole('button', { name: 'Bắt đầu tách lời' }).click();
  await expect(page.getByText('Máy đang nghe video…')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Huỷ' }).click();
  await expect(page.getByText('Đã huỷ.')).toBeVisible({ timeout: 1500 });
  expect(await readDb<any[]>(page, 'videos')).toEqual([]);
});
