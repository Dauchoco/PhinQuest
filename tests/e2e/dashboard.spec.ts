import { expect, test } from '@playwright/test';
import { completeSetup, importLesson, mockSpeech, readDb, samplePhrases } from './helpers';

/** Ghi thẳng các lượt thử mẫu vào IndexedDB (14 ngày, cả hai phần). */
async function seedAttempts(page: import('@playwright/test').Page, lessonId: string) {
  const sentences = await readDb<any[]>(page, 'sentences');
  await page.evaluate(async ({ lessonId, sentences }) => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('luyen-noi'); q.onsuccess = () => r(q.result); });
    const tx = db.transaction(['attempts', 'recordings'], 'readwrite');
    const now = Date.now();
    let n = 0;
    for (let day = 13; day >= 0; day--) {
      if (day % 3 === 1) continue;
      for (const s of sentences) {
        const base = 45 + (13 - day) * 3 + (s.order % 2) * 6;
        const id = `seed${n++}`;
        tx.objectStore('recordings').put(new Blob(['x'], { type: 'audio/webm' }), 'rec' + id);
        tx.objectStore('attempts').put({
          id, lessonId, sentenceId: s.id, sentenceText: s.text, locale: 'en-US', mode: day % 2 ? 'roleplay' : 'practice',
          createdAt: now - day * 86_400_000 - (4 - s.order) * 60_000, durationSec: 3, recordingId: 'rec' + id, status: 'scored',
          components: { accuracy: Math.min(98, base + 5), completeness: Math.min(100, base + 20), fluency: base - 10, prosody: base - 15 },
          words: s.text.split(' ').map((w: string, i: number) => ({ word: w, accuracy: i === 1 && day > 4 ? 40 : 90, errorType: i === 1 && day > 4 ? 'Mispronunciation' : 'None' })),
          raw: null,
        });
      }
    }
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  }, { lessonId, sentences });
}

test('thống kê: thẻ số, biểu đồ, từ hay sai, từng bài; đổi cách tính thì số đổi', async ({ page }) => {
  await mockSpeech(page, { phrases: samplePhrases });
  await completeSetup(page);
  const id = await importLesson(page);
  await seedAttempts(page, id);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/me');
  await page.reload();
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await expect(page.getByText('Độ chính xác theo ngày')).toBeVisible();
  await expect(page.locator('.recharts-line').first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'you', exact: true })).toBeVisible();
  const avgBefore = await page.locator('.tile-value').first().innerText();
  await page.getByRole('button', { name: /Bài|dialog/ }).first().click();
  await expect(page.getByText('Do you have a pet?')).toBeVisible();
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
