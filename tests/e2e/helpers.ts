import type { Page } from '@playwright/test';
import type { MockSpeechOptions } from '../../src/azure/mockSpeech';

/** Cài Azure giả trước khi trang chạy. */
export async function mockSpeech(page: Page, config: MockSpeechOptions = {}) {
  await page.addInitScript((c) => { (window as any).__mockSpeechConfig = c; }, config);
}

/** Bỏ qua thiết lập lần đầu: ghi thẳng cài đặt vào IndexedDB rồi tải lại. */
export async function completeSetup(page: Page) {
  await page.goto('/#/huong-dan');
  await page.evaluate(async () => {
    const req = indexedDB.open('luyen-noi', 1);
    await new Promise<void>((resolve, reject) => {
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('lessons', { keyPath: 'id' });
        db.createObjectStore('videos', { keyPath: 'id' });
        db.createObjectStore('sentences', { keyPath: 'id' }).createIndex('lessonId', 'lessonId');
        const a = db.createObjectStore('attempts', { keyPath: 'id' });
        a.createIndex('lessonId', 'lessonId'); a.createIndex('createdAt', 'createdAt'); a.createIndex('status', 'status');
        db.createObjectStore('recordings'); db.createObjectStore('pendingAudio'); db.createObjectStore('settings');
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('settings', 'readwrite');
        tx.objectStore('settings').put({
          azureKey: 'test-key', azureRegion: 'southeastasia', setupDone: true, lastBackupAt: Date.now(), lastDataChangeAt: null,
          formula: { enabled: { accuracy: true, completeness: true, fluency: false, prosody: false },
            weights: { accuracy: 70, completeness: 30, fluency: 0, prosody: 0 }, passThreshold: 70 },
        }, 'app');
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });
  });
  await page.goto('/#/');
  await page.reload();
}
