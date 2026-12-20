import { expect, test } from '@playwright/test';
import { micFrom, mockSpeech, readDb, samplePhrases } from './helpers';

test.use(micFrom('tests/fixtures/tone.wav'));

/** Đi hết một vòng như chị sẽ dùng. Chạy được trên bản build (E2E_PREVIEW=1). */
test('một vòng đầy đủ: thiết lập → thêm bài → sửa → bé luyện → nhập vai → thống kê → sao lưu → hướng dẫn', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases, assessScores: [88] });
  await page.goto('/');
  await expect(page).toHaveURL(/#\/thiet-lap/);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByRole('button', { name: 'Tải bộ nghe giọng nói' }).click();
  await expect(page.getByText('Đã tải xong')).toBeVisible();
  await page.getByRole('button', { name: /Nói thử/ }).click();
  await page.getByRole('button', { name: 'Nghe rõ, tiếp tục' }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Cho phép giữ dữ liệu' }).click();
  await page.getByRole('button', { name: /Xong! Thêm bài đầu tiên/ }).click();

  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await page.waitForFunction(() => (document.querySelector('#range-to') as HTMLInputElement)?.value !== '0:00');
  await page.getByLabel('Từ (phút:giây)').fill('0:02');
  await page.getByLabel('Đến (phút:giây)').fill('0:12');
  await page.getByRole('button', { name: 'Bắt đầu tách lời' }).click();
  await page.waitForURL(/#\/me\/bai\//);
  await page.getByLabel('Lời thoại câu 1').fill('Do you have a cat?');
  await page.getByRole('button', { name: 'Lưu bài' }).first().click();
  await page.waitForURL(/#\/me$/);
  const sentences = await readDb<any[]>(page, 'sentences');
  expect(sentences.some((s) => s.text === 'Do you have a cat?')).toBe(true);

  // Bé luyện một câu
  await page.getByRole('link', { name: /Về chỗ học của bé/ }).click();
  await page.locator('.lesson-card').first().click();
  await page.getByRole('button', { name: /Luyện từng câu/ }).click();
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('5 sao')).toBeVisible();

  // Nhập vai một lượt
  await page.getByRole('button', { name: /Thư viện/ }).click();
  await page.locator('.lesson-card').first().click();
  await page.getByRole('button', { name: /Nhập vai/ }).click();
  await page.getByRole('button', { name: /Bắt đầu nhập vai/ }).click();
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel('5 sao')).toBeVisible();

  // Thống kê
  await page.goto('/#/me');
  await expect(page.getByRole('cell', { name: '1/4', exact: true })).toBeVisible();
  expect(await readDb<any[]>(page, 'attempts')).toHaveLength(2);
  await expect(page.locator('.tile-value').nth(1)).toHaveText('1');

  // Sao lưu gọn
  await page.goto('/#/me/sao-luu');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải bản gọn' }).click();
  expect((await dl).suggestedFilename()).toMatch(/^luyen-noi-sao-luu-gon-.*\.zip$/);

  // Hướng dẫn
  await page.goto('/#/huong-dan');
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(8);
  await expect(page.getByRole('heading', { name: '3. Thiết lập lần đầu: tải bộ nghe giọng nói' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /8\. Phụ lục: chấm bằng Azure \(không bắt buộc\)/ })).toBeVisible();
  await expect(page.locator('img[src$="thiet-lap-tai.png"]')).toHaveCount(1);
});
