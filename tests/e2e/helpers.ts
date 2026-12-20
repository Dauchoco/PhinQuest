import type { Page } from '@playwright/test';
import type { MockSpeechOptions } from '../../src/azure/mockSpeech';

/** Cài Azure giả trước khi trang chạy. */
export async function mockSpeech(page: Page, config: MockSpeechOptions = {}) {
  await page.addInitScript((c) => { (window as any).__mockSpeechConfig = c; }, config);
}

/** Ghi lại các tiếng phát bằng thẻ <audio> (để kiểm tra nút "Nghe con nói"). */
export async function trackAudio(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.__audios = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (this instanceof HTMLAudioElement) w.__audios.push(this);
      return play.call(this);
    };
  });
}

/** Số tiếng <audio> đã phát và số tiếng đang phát. */
export async function audioState(page: Page): Promise<{ played: number; playing: number }> {
  return page.evaluate(() => {
    const list = ((window as any).__audios ?? []) as HTMLAudioElement[];
    return { played: list.length, playing: list.filter((a) => !a.paused).length };
  });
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

export const samplePhrases = [
  { speaker: 1, startMs: 0, endMs: 2000, text: 'Do you have a pet?', words: [
    { text: 'Do', startMs: 0, endMs: 300 }, { text: 'you', startMs: 300, endMs: 600 }, { text: 'have', startMs: 600, endMs: 900 },
    { text: 'a', startMs: 900, endMs: 1000 }, { text: 'pet', startMs: 1000, endMs: 1800 } ] },
  { speaker: 2, startMs: 2500, endMs: 4500, text: 'Yes, I have a dog.', words: [
    { text: 'Yes', startMs: 2500, endMs: 2900 }, { text: 'I', startMs: 3000, endMs: 3200 }, { text: 'have', startMs: 3200, endMs: 3500 },
    { text: 'a', startMs: 3500, endMs: 3600 }, { text: 'dog', startMs: 3600, endMs: 4400 } ] },
  { speaker: 1, startMs: 5000, endMs: 6500, text: 'What is its name?', words: [
    { text: 'What', startMs: 5000, endMs: 5300 }, { text: 'is', startMs: 5300, endMs: 5500 }, { text: 'its', startMs: 5500, endMs: 5800 },
    { text: 'name', startMs: 5800, endMs: 6400 } ] },
  { speaker: 2, startMs: 7000, endMs: 8500, text: 'Its name is Max.', words: [
    { text: 'Its', startMs: 7000, endMs: 7300 }, { text: 'name', startMs: 7300, endMs: 7600 }, { text: 'is', startMs: 7600, endMs: 7800 },
    { text: 'Max', startMs: 7800, endMs: 8400 } ] },
];

/** Thêm bài qua giao diện (Azure giả phải đã cài bằng mockSpeech). Trả về id bài. */
export async function importLesson(page: Page, from = '0:02', to = '0:12', save = true, video = 'tests/fixtures/dialog.mp4'): Promise<string> {
  await page.goto('/#/me/them-bai');
  await page.getByTestId('video-file').setInputFiles(video);
  await cutRange(page, from, to);
  await page.getByRole('button', { name: 'Tạo bài', exact: true }).click();
  await page.waitForURL(/#\/me\/bai\//);
  const id = page.url().split('/bai/')[1];
  if (save) {
    await page.getByRole('button', { name: 'Lưu bài' }).first().click();
    await page.waitForURL(/#\/me$/);
  }
  return id;
}

const secOf = (t: string) => { const [m, s] = t.split(':'); return Number(m) * 60 + Number(s); };

/** Tua video tới giây t (chuột ở ngoài thanh thời gian) rồi nhấn S để cắt. */
export async function cutAt(page: Page, t: number) {
  await page.mouse.move(2, 2);
  await page.evaluate(async (t) => {
    (document.activeElement as HTMLElement | null)?.blur(); // rời ô chữ (đang gõ thì phím S không cắt)
    const v = document.querySelector('video.preview-video') as HTMLVideoElement;
    await new Promise<void>((r) => { v.addEventListener('seeked', () => r(), { once: true }); v.currentTime = t; });
  }, t);
  await page.keyboard.press('s');
}

/** Trên thanh cắt: chỉ giữ đoạn [from, to] (phút:giây), bỏ phần trước và sau. */
export async function cutRange(page: Page, from: string, to: string) {
  await page.getByTestId('cut-timeline').waitFor();
  const duration = await page.evaluate(() => (document.querySelector('video.preview-video') as HTMLVideoElement).duration);
  const a = secOf(from);
  const b = secOf(to);
  if (a > 0) await cutAt(page, a);
  if (b < duration - 0.5) await cutAt(page, b);
  if (b < duration - 0.5) await page.getByLabel(`Bỏ đoạn ${a > 0 ? 3 : 2}`).check();
  if (a > 0) await page.getByLabel('Bỏ đoạn 1').check();
}

/** Đọc một bản ghi trong IndexedDB. */
export async function readDb<T = any>(page: Page, store: string, key?: string): Promise<T> {
  return page.evaluate(async ({ store, key }) => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('luyen-noi'); q.onsuccess = () => r(q.result); });
    const out = await new Promise<any>((r) => {
      const os = db.transaction(store).objectStore(store);
      const q = key === undefined ? os.getAll() : os.get(key);
      q.onsuccess = () => r(q.result);
    });
    db.close();
    return out;
  }, { store, key });
}

/** launchOptions cho test.use: micro giả đọc từ file. */
export function micFrom(file: string | null, allowMic = true) {
  const args = ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
  if (allowMic) args.push('--use-fake-ui-for-media-stream');
  if (file) args.push(`--use-file-for-fake-audio-capture=${file}`);
  return { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined, args } };
}

export async function countAttempts(page: Page): Promise<number> {
  return (await readDb<any[]>(page, 'attempts')).length;
}

/** Ghi thẳng các lượt thử mẫu vào IndexedDB (14 ngày, cả hai phần). */
export async function seedAttempts(page: Page, lessonId: string) {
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
