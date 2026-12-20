import { expect, test } from '@playwright/test';
import { completeSetup, importLesson, mockSpeech, samplePhrases, seedAttempts } from './helpers';

test('thống kê: thẻ số, biểu đồ, từ hay sai, từng bài; đổi cách tính thì số đổi', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  const id = await importLesson(page);
  await seedAttempts(page, id);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/me');
  await page.reload();
  const sum = page.getByTestId('quick-summary');
  await expect(sum).toContainText('Tuần này con luyện');
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await expect(sum).toContainText('Từ trước đến nay con luyện');
  await expect(sum).toContainText('Lượt gần nhất');
  await expect(sum.getByRole('button', { name: /Nghe/ })).toBeVisible();
  await expect(sum).not.toContainText('Câu khó nhất'); // mọi câu trong dữ liệu mẫu đều đã đạt
  await expect(page.getByText('Độ chính xác theo ngày')).toBeVisible();
  await expect(page.locator('.recharts-line').first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'you', exact: true })).toBeVisible();
  const avgBefore = await page.locator('.tile-value').first().innerText();
  await page.getByRole('button', { name: /Bài|dialog/ }).first().click();
  await expect(page.locator('.lesson-detail').getByText('Do you have a pet?')).toBeVisible();
  await page.screenshot({ path: 'test-results/dashboard.png', fullPage: true });

  await page.goto('/#/me/cach-tinh-diem');
  await page.getByRole('combobox').selectOption('advanced');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã lưu.')).toBeVisible();
  await page.screenshot({ path: 'test-results/scoring.png', fullPage: true });
  await page.goto('/#/me');
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await expect(page.locator('.tile-value').first()).not.toHaveText(avgBefore);
});

test('chưa luyện gì: chỉ một lời nhắc, không có thẻ Tóm tắt', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  await page.goto('/#/me');
  await expect(page.getByText(/chưa luyện bài nào/)).toHaveCount(1);
  await expect(page.getByTestId('quick-summary')).toHaveCount(0);
});
