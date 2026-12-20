import { expect, test } from '@playwright/test';
import { completeSetup, mockSpeech, readDb } from './helpers';

const phrases = [
  { speaker: 1, startMs: 0, endMs: 2000, text: 'Do you have a pet?', words: [
    { text: 'Do', startMs: 0, endMs: 300 }, { text: 'you', startMs: 300, endMs: 600 }, { text: 'have', startMs: 600, endMs: 900 },
    { text: 'a', startMs: 900, endMs: 1000 }, { text: 'pet', startMs: 1000, endMs: 1800 } ] },
  { speaker: 2, startMs: 2500, endMs: 4500, text: 'Yes, I have a dog.', words: [
    { text: 'Yes', startMs: 2500, endMs: 2900 }, { text: 'I', startMs: 3000, endMs: 3200 }, { text: 'have', startMs: 3200, endMs: 3500 },
    { text: 'a', startMs: 3500, endMs: 3600 }, { text: 'dog', startMs: 3600, endMs: 4400 } ] },
  { speaker: 1, startMs: 5000, endMs: 6500, text: 'What is its name?', words: [
    { text: 'What', startMs: 5000, endMs: 5300 }, { text: 'is', startMs: 5300, endMs: 5500 }, { text: 'its', startMs: 5500, endMs: 5800 },
    { text: 'name', startMs: 5800, endMs: 6400 } ] },
];

test('thêm video, chọn đoạn, tách lời rồi mở trang cài đặt bài', async ({ page }) => {
  await mockSpeech(page, { phrases, delayMs: 300 });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await expect(page.getByLabel('Đến (phút:giây)')).not.toHaveValue('0:00');
  await page.getByLabel('Từ (phút:giây)').fill('0:02');
  await page.getByLabel('Đến (phút:giây)').fill('0:12');
  await page.getByRole('button', { name: 'Bắt đầu tách lời' }).click();
  await expect(page.getByText(/Chuẩn bị bộ nghe giọng nói/)).toBeVisible();
  await expect(page.getByRole('progressbar', { name: /Tiến độ tải bộ nghe giọng nói/ })).toBeVisible();
  await expect(page.getByText('Máy đang nghe video…')).toBeVisible();
  await expect(page).toHaveURL(/#\/me\/bai\//, { timeout: 20_000 });
  const lesson = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('luyen-noi'); q.onsuccess = () => r(q.result); });
    const all = await new Promise<any[]>((r) => { const q = db.transaction('lessons').objectStore('lessons').getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    return all[0];
  });
  expect(lesson.status).toBe('draft');
  expect(lesson.rangeStartSec).toBe(2);
});

test('đoạn chọn sai thì báo và không cho bắt đầu', async ({ page }) => {
  await mockSpeech(page, { phrases });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await expect(page.getByLabel('Đến (phút:giây)')).not.toHaveValue('0:00');
  await page.getByLabel('Đến (phút:giây)').fill('0:50');
  await expect(page.getByText('vượt quá độ dài video')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu tách lời' })).toBeDisabled();
});

test('rời trang khi đang tách lời → huỷ, không tự nhảy sang trang sửa bài, không để lại video', async ({ page }) => {
  await mockSpeech(page, { phrases, delayMs: 1500 });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await expect(page.getByLabel('Đến (phút:giây)')).not.toHaveValue('0:00');
  await page.getByRole('button', { name: 'Bắt đầu tách lời' }).click();
  await expect(page.getByText(/Chuẩn bị bộ nghe giọng nói/)).toBeVisible();
  await page.getByRole('link', { name: 'Thống kê' }).click();
  await expect(page).toHaveURL(/#\/me$/);
  await page.waitForTimeout(7000);
  await expect(page).toHaveURL(/#\/me$/);
  expect(await readDb<any[]>(page, 'lessons')).toEqual([]);
  expect(await readDb<any[]>(page, 'videos')).toEqual([]);
});
