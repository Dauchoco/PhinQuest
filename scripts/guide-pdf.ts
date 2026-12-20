import { test } from '@playwright/test';

test('xuất hướng dẫn ra PDF', async ({ page }) => {
  await page.goto('/#/huong-dan');
  await page.locator('img').first().waitFor();
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: 'public/huong-dan/huong-dan.pdf', format: 'A4', printBackground: true,
    margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' },
  });
});
