import { expect, test } from '@playwright/test';
import { mockSpeech } from './helpers';

test('thiết lập lần đầu đi hết các bước và được nhớ sau khi tải lại', async ({ page }) => {
  await mockSpeech(page);
  await page.goto('/');
  await expect(page).toHaveURL(/#\/thiet-lap/);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByRole('button', { name: 'Tải bộ nghe giọng nói' }).click();
  await expect(page.getByText('Đã tải xong')).toBeVisible();
  await page.getByRole('button', { name: /Nói thử/ }).click();
  await page.getByRole('button', { name: 'Nghe rõ, tiếp tục' }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Cho phép giữ dữ liệu' }).click();
  await page.getByRole('button', { name: /Xong! Thêm bài đầu tiên/ }).click();
  await expect(page).toHaveURL(/#\/me\/them-bai/);
  await page.goto('/#/');
  await page.reload();
  await expect(page).not.toHaveURL(/thiet-lap/);
});
