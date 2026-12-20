import { describe, expect, it } from 'vitest';
import { WhisperClient } from '../../src/local/localSpeech';
import { SpeechError } from '../../src/azure/speechService';
import type { WorkerRequest, WorkerResponse } from '../../src/local/protocol';

/** Worker giả: ghi lại tin nhắn, test tự trả lời. */
class FakeWorker {
  static all: FakeWorker[] = [];
  sent: WorkerRequest[] = [];
  terminated = false;
  onmessage: ((ev: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((ev: ErrorEvent) => void) | null = null;
  constructor() { FakeWorker.all.push(this); }
  postMessage(m: WorkerRequest) { this.sent.push(m); }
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
