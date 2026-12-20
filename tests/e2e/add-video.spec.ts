import { expect, test } from '@playwright/test';
import { completeSetup, cutAt, cutRange, mockSpeech, readDb } from './helpers';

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
  await cutRange(page, '0:02', '0:12');
  await page.getByRole('button', { name: 'Tạo bài', exact: true }).click();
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

test('đoạn quá ngắn thì báo và không cho tạo bài', async ({ page }) => {
  await mockSpeech(page, { phrases });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await page.getByTestId('cut-timeline').waitFor();
  await cutAt(page, 1);
  await expect(page.getByText(/ngắn quá/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Tạo 2 bài/ })).toBeDisabled();
  await page.getByLabel('Bỏ đoạn 1').check();
  await expect(page.getByRole('button', { name: 'Tạo bài', exact: true })).toBeEnabled();
});

test('cắt bằng chuột + phím S, kéo/xoá vạch, đặt tên, bỏ đoạn, tạo nhiều bài', async ({ page }) => {
  await mockSpeech(page, { phrases });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  const bar = page.getByTestId('cut-timeline');
  await bar.waitFor();
  await bar.scrollIntoViewIfNeeded();
  const box = (await bar.boundingBox())!;
  // Chuột trên thanh ở 52% (10,4 giây) rồi nhấn S → cắt đúng chỗ chuột.
  await page.mouse.move(box.x + box.width * 0.52, box.y + box.height / 2);
  await expect(page.getByTestId('cut-hover')).toContainText('0:10');
  await page.keyboard.press('s');
  await expect(page.getByTestId('cut-0')).toBeVisible();
  // Chuột ngoài thanh → cắt ở chỗ video đang phát.
  await cutAt(page, 2);
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(3);
  // Gõ chữ s trong ô tên không cắt thêm.
  await page.getByLabel('Tên đoạn 2').pressSequentially('Pets');
  await page.getByLabel('Tên đoạn 3').pressSequentially('School');
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(3);
  // Thêm một vạch rồi xoá bằng Delete.
  await cutAt(page, 15);
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(4);
  await page.getByTestId('cut-2').click();
  // Chọn vạch rồi cắt thêm chỗ khác: Delete không được xoá nhầm vạch mới.
  await cutAt(page, 18);
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(5);
  await page.keyboard.press('Delete');
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(5);
  await page.getByTestId('cut-3').getByRole('button').click();
  await page.getByTestId('cut-2').click();
  await page.keyboard.press('Delete');
  await expect(page.getByLabel(/Tên đoạn/)).toHaveCount(3);
  await expect(page.getByLabel('Tên đoạn 3')).toHaveValue('School');
  // Kéo vạch 10,4 giây sang 12 giây.
  const mark = (await page.getByTestId('cut-1').boundingBox())!;
  await page.mouse.move(mark.x + mark.width / 2, mark.y + mark.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, mark.y + mark.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.getByLabel('Bỏ đoạn 1').check();
  await page.getByRole('button', { name: 'Tạo 2 bài' }).click();
  await expect(page.getByText('Đã tạo 2 bài')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('link', { name: /Mở để kiểm tra/ })).toHaveCount(2);
  const lessons = (await readDb<any[]>(page, 'lessons')).sort((a, b) => a.rangeStartSec - b.rangeStartSec);
  expect(lessons.map((l) => [l.title, Math.round(l.rangeStartSec * 10) / 10, l.status])).toEqual([['Pets', 2, 'draft'], ['School', 12, 'draft']]);
  expect(lessons[0].rangeEndSec).toBeCloseTo(12, 0);
  expect(await readDb<any[]>(page, 'videos')).toHaveLength(1);
});

test('rời trang khi đang tách lời → huỷ, không tự nhảy sang trang sửa bài, không để lại video', async ({ page }) => {
  await mockSpeech(page, { phrases, delayMs: 1500 });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await page.getByRole('button', { name: 'Tạo bài', exact: true }).click();
  await expect(page.getByText(/Chuẩn bị bộ nghe giọng nói/)).toBeVisible();
  await page.getByRole('link', { name: 'Thống kê' }).click();
  await expect(page).toHaveURL(/#\/me$/);
  await page.waitForTimeout(7000);
  await expect(page).toHaveURL(/#\/me$/);
  expect(await readDb<any[]>(page, 'lessons')).toEqual([]);
  expect(await readDb<any[]>(page, 'videos')).toEqual([]);
});

test('đang nghe thử một đoạn mà tua chỗ khác bằng thanh của video → video không tự dừng', async ({ page }) => {
  await mockSpeech(page, { phrases });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await page.getByTestId('cut-timeline').waitFor();
  await cutAt(page, 5);
  await page.getByRole('button', { name: /Nghe thử/ }).first().click();
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const v = document.querySelector('video.preview-video') as HTMLVideoElement;
    await new Promise<void>((r) => { v.addEventListener('seeked', () => r(), { once: true }); v.currentTime = 10; });
  });
  await page.waitForTimeout(800);
  const [paused, t] = await page.evaluate(() => { const v = document.querySelector('video.preview-video') as HTMLVideoElement; return [v.paused, v.currentTime]; });
  expect(paused).toBe(false);
  expect(t).toBeGreaterThan(10);
});

test('huỷ khi đang làm bài thứ hai → hiện bài đã xong, không phải tạo lại', async ({ page }) => {
  await mockSpeech(page, { phrases, delayMs: 1500 });
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  await page.getByTestId('cut-timeline').waitFor();
  await cutAt(page, 10);
  await page.getByRole('button', { name: 'Tạo 2 bài' }).click();
  await expect(page.getByText('Đang làm bài 2/2')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Huỷ' }).click();
  await expect(page.getByText('Đã huỷ')).toBeVisible();
  await expect(page.getByRole('link', { name: /Mở để kiểm tra/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Tạo 2 bài/ })).toHaveCount(0);
  expect(await readDb<any[]>(page, 'lessons')).toHaveLength(1);
});

test('Ctrl+Z / Ctrl+Y ở màn hình cắt: thêm/xoá/kéo vạch, đặt tên, nút ↶ ↷', async ({ page }) => {
  await completeSetup(page);
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/dialog.mp4');
  const bar = page.getByTestId('cut-timeline');
  await bar.waitFor();
  const undoBtn = page.getByRole('button', { name: '↶ Hoàn tác' });
  const redoBtn = page.getByRole('button', { name: '↷ Làm lại' });
  await expect(undoBtn).toBeDisabled();
  const names = page.getByLabel(/Tên đoạn/);
  const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await cutAt(page, 5);
  await cutAt(page, 10);
  await expect(names).toHaveCount(3);
  await page.getByLabel('Tên đoạn 1').pressSequentially('Pets');
  await blur();
  await page.getByTestId('cut-1').getByRole('button').click();
  await expect(names).toHaveCount(2);

  await page.keyboard.press('Control+z'); // vạch vừa xoá quay lại
  await expect(names).toHaveCount(3);
  await page.keyboard.press('Control+z'); // gõ "Pets" là một bước
  await expect(page.getByLabel('Tên đoạn 1')).toHaveValue('');
  await page.keyboard.press('Control+z'); // bỏ vạch 10 giây
  await expect(names).toHaveCount(2);
  await page.keyboard.press('Control+y');
  await expect(names).toHaveCount(3);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByLabel('Tên đoạn 1')).toHaveValue('Pets');

  // Kéo vạch 5 giây sang ~7 giây: cả lần kéo là một bước.
  await bar.scrollIntoViewIfNeeded();
  const box = (await bar.boundingBox())!;
  const mark = (await page.getByTestId('cut-0').boundingBox())!;
  await page.mouse.move(mark.x + mark.width / 2, mark.y + mark.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.36, mark.y + mark.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('cut-0')).toHaveAttribute('title', /0:07/);
  await page.mouse.move(2, 2);
  await undoBtn.click();
  await expect(page.getByTestId('cut-0')).toHaveAttribute('title', /0:05/);
  await redoBtn.click();
  await expect(page.getByTestId('cut-0')).toHaveAttribute('title', /0:07/);
  await expect(redoBtn).toBeDisabled();

  // Hoàn tác khi đang chọn vạch: bỏ chọn, Delete không xoá nhầm.
  await page.getByTestId('cut-1').click();
  await undoBtn.click();
  await page.keyboard.press('Delete');
  await expect(names).toHaveCount(3);

  // Chọn file khác → lịch sử trống.
  await page.getByTestId('video-file').setInputFiles('tests/fixtures/guide-dialog.mp4');
  await expect(names).toHaveCount(1);
  await expect(undoBtn).toBeDisabled();
});
