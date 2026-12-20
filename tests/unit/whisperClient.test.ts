import { describe, expect, it } from 'vitest';
import { createLocalSpeech, WhisperClient } from '../../src/local/localSpeech';
import { encodeWav } from '../../src/audio/wav';
import { SpeechError } from '../../src/azure/speechService';
import type { WorkerRequest, WorkerResponse } from '../../src/local/protocol';

/** Worker giả: ghi lại tin nhắn, test tự trả lời. */
class FakeWorker {
  static all: FakeWorker[] = [];
  sent: WorkerRequest[] = [];
  transfers: Transferable[][] = [];
  terminated = false;
  onmessage: ((ev: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((ev: ErrorEvent) => void) | null = null;
  constructor() { FakeWorker.all.push(this); }
  postMessage(m: WorkerRequest, transfer: Transferable[] = []) { this.sent.push(m); this.transfers.push(transfer); }
  terminate() { this.terminated = true; }
  reply(m: WorkerResponse | { id: number; ok: true; result: unknown }) { this.onmessage?.({ data: m } as MessageEvent<WorkerResponse>); }
  lastId() { return this.sent[this.sent.length - 1].id; }
}

const make = () => { FakeWorker.all = []; return new WhisperClient(() => new FakeWorker() as unknown as Worker); };

describe('WhisperClient', () => {
  it('gửi init trước, khớp kết quả theo id, chuyển tiến độ tải', async () => {
    const c = make();
    const progress: number[] = [];
    c.onProgress((p) => progress.push(p.loadedBytes));
    const a = c.call<string>({ type: 'load' });
    const b = c.call<string>({ type: 'load' });
    const w = FakeWorker.all[0];
    expect(w.sent[0].type).toBe('init');
    w.reply({ type: 'progress', loadedBytes: 5, totalBytes: 10 });
    w.reply({ id: w.sent[2].id, ok: true, result: 'B' });
    w.reply({ id: w.sent[1].id, ok: true, result: 'A' });
    expect(await a).toBe('A');
    expect(await b).toBe('B');
    expect(progress).toEqual([5]);
  });

  it('huỷ: việc đang chờ bị huỷ ngay (AbortError), Worker bị dừng, lần sau tạo Worker mới', async () => {
    const c = make();
    const p = c.call({ type: 'load' });
    c.cancel();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    expect(FakeWorker.all[0].terminated).toBe(true);
    void c.call({ type: 'load' });
    expect(FakeWorker.all).toHaveLength(2);
  });

  it('lỗi không rõ (vd. WASM hỏng): báo lỗi rồi bỏ Worker cũ, lần sau tạo mới', async () => {
    const c = make();
    const p = c.call({ type: 'load' });
    const w = FakeWorker.all[0];
    w.reply({ id: w.lastId(), ok: false, kind: 'unknown', message: 'Aborted()' });
    await expect(p).rejects.toBeInstanceOf(SpeechError);
    expect(w.terminated).toBe(true);
    void c.call({ type: 'load' });
    expect(FakeWorker.all).toHaveLength(2);
  });

  it('lỗi tải mô hình thì giữ Worker (Worker tự cho thử lại)', async () => {
    const c = make();
    const p = c.call({ type: 'load' });
    const w = FakeWorker.all[0];
    w.reply({ id: w.lastId(), ok: false, kind: 'model', message: 'fetch failed' });
    await expect(p).rejects.toMatchObject({ kind: 'model' });
    expect(w.terminated).toBe(false);
  });
});

describe('createLocalSpeech', () => {
  const wav = () => encodeWav(new Float32Array(16000), 16000);
  it('tách lời: chuyển hẳn âm thanh sang Worker (không chép), nhận câu đã có người nói từ Worker', async () => {
    const c = make();
    const speech = createLocalSpeech(c);
    const phrases = [{ speaker: 1, startMs: 0, endMs: 900, text: 'Hi.', words: [{ text: 'Hi.', startMs: 0, endMs: 900 }] }];
    const p = speech.transcribe(wav(), 'en-US');
    await new Promise((r) => setTimeout(r, 20));
    const w = FakeWorker.all[0];
    const req = w.sent[1] as Extract<WorkerRequest, { type: 'transcribe' }>;
    expect(req.type).toBe('transcribe');
    expect(w.transfers[1]).toEqual([req.pcm.buffer]);
    w.reply({ id: req.id, ok: true, result: phrases });
    expect(await p).toEqual(phrases);
  });
  it('chấm: cũng chuyển hẳn âm thanh', async () => {
    const c = make();
    const speech = createLocalSpeech(c);
    void speech.assess(wav(), 'Hi.', 'en-US').catch(() => {});
    await new Promise((r) => setTimeout(r, 20));
    const w = FakeWorker.all[0];
    const req = w.sent[1] as Extract<WorkerRequest, { type: 'score' }>;
    expect(w.transfers[1]).toEqual([req.pcm.buffer]);
  });
});
