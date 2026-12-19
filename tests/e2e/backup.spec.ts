import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { completeSetup, importLesson, mockSpeech, readDb, samplePhrases } from './helpers';

test('sao lưu đầy đủ rồi khôi phục thay thế trong trình duyệt thật: video và bài còn nguyên, không có khoá', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  await importLesson(page);

  await page.goto('/#/me/sao-luu');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải bản đầy đủ' }).click();
  const download = await dl;
  expect(download.suggestedFilename()).toMatch(/^luyen-noi-sao-luu-day-du-.*\.zip$/);
  const path = await download.path();
  expect((await readFile(path)).includes(Buffer.from('test-key'))).toBe(false);
  await expect(page.getByText(/Đã tạo file/)).toBeVisible();

  page.on('dialog', (d) => void d.accept());
  await page.getByTestId('backup-file').setInputFiles(path);
  await page.getByText('Thay thế', { exact: true }).click();
  await page.getByRole('button', { name: 'Khôi phục' }).click();
  await expect(page.getByText(/Đã khôi phục 1 bài/)).toBeVisible();

  const videos = await readDb<any[]>(page, 'videos');
  expect(videos).toHaveLength(1);
  expect(await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('luyen-noi'); q.onsuccess = () => r(q.result); });
    const v = await new Promise<any>((r) => { const q = db.transaction('videos').objectStore('videos').getAll(); q.onsuccess = () => r(q.result[0]); });
    db.close();
    return v.blob.size;
  })).toBe((await readFile('tests/fixtures/dialog.mp4')).length);
  await page.goto('/#/');
  await expect(page.locator('.lesson-card')).toHaveCount(1);
});
