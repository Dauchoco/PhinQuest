import { expect, test, type Page } from '@playwright/test';
import { completeSetup, importLesson, micFrom, mockSpeech, samplePhrases, seedAttempts } from '../tests/e2e/helpers';

const OUT = 'public/huong-dan/img/';
/** Video minh hoạ (tests/fixtures/make-guide-video.sh): hai nhân vật, có phụ đề in sẵn. */
const GUIDE_VIDEO = 'tests/fixtures/guide-dialog.mp4';
const mic = micFrom('tests/fixtures/tone.wav');
test.use({ ...mic, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

const shot = (page: Page, name: string) => page.screenshot({ path: OUT + name });

test('chụp ảnh cho hướng dẫn', async ({ page }) => {
  test.setTimeout(120_000);
  await mockSpeech(page, { phrases: samplePhrases, assessScores: [86, 92] });

  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByRole('button', { name: 'Tải bộ nghe giọng nói' }).click();
  await expect(page.getByText('Đã tải xong')).toBeVisible();
  await shot(page, 'thiet-lap-tai.png');

  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles(GUIDE_VIDEO);
  await page.waitForFunction(() => (document.querySelector('#range-to') as HTMLInputElement)?.value !== '0:00');
  await page.getByLabel('Từ (phút:giây)').fill('0:02');
  await page.getByLabel('Đến (phút:giây)').fill('0:12');
  await shot(page, 'them-bai.png');

  const id = await importLesson(page, '0:02', '0:12', false, GUIDE_VIDEO);
  await page.getByLabel('Tên vai A').fill('Tom');
  await page.getByLabel('Tên vai B').fill('Lily');
  await page.getByLabel(/Che phụ đề/).check();
  await shot(page, 'sua-bai.png');
  await page.getByRole('button', { name: 'Lưu bài' }).first().click();
  await page.waitForURL(/#\/me$/);
  await page.evaluate(async (lessonId) => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('luyen-noi'); q.onsuccess = () => r(q.result); });
    const tx = db.transaction('lessons', 'readwrite');
    const os = tx.objectStore('lessons');
    const q = os.get(lessonId);
    q.onsuccess = () => os.put({ ...q.result, title: 'At the pet shop' });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  }, id);
  await seedAttempts(page, id);

  await page.goto('/#/');
  await page.reload();
  await expect(page.locator('.lesson-card')).toHaveCount(1);
  await shot(page, 'thu-vien.png');

  await page.goto(`/#/hoc/${id}/tung-cau`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Xong/ }).click();
  await expect(page.getByLabel(/sao$/).first()).toBeVisible();
  await shot(page, 'luyen-cau.png');

  await page.goto(`/#/hoc/${id}/nhap-vai/B`);
  await page.getByRole('button', { name: /Bắt đầu/ }).click();
  await expect(page.getByText('Đến lượt con nói!')).toBeVisible({ timeout: 15_000 });
  await shot(page, 'nhap-vai.png');

  await page.goto('/#/me');
  await page.reload();
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await expect(page.locator('.recharts-line').first()).toBeVisible();
  await page.screenshot({ path: OUT + 'thong-ke.png', fullPage: false });

  await page.goto('/#/me/cach-tinh-diem');
  await expect(page.getByText(/Với mốc này, con đạt/)).toBeVisible();
  await shot(page, 'cach-tinh-diem.png');

  await page.goto('/#/me/sao-luu');
  await shot(page, 'sao-luu.png');
});
