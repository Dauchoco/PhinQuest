import { SpeechError, type AssessmentResult, type LoadProgress, type RawPhrase, type SpeechService } from '../azure/speechService';
import { assignSpeakers, countLongPauses } from './diarize';
import type { WorkerRequest, WorkerResponse } from './protocol';
import { chunksToSentences, type WhisperChunk } from './sentences';
import { readWav } from './wav';
import { scoreFromTokenProbs, type TokenProb } from './wordProbScore';

type Pending = { resolve: (v: unknown) => void; reject: (e: unknown) => void };
type Req = WorkerRequest extends infer R ? (R extends WorkerRequest ? Omit<R, 'id'> : never) : never;

/** Nói chuyện với Worker chạy Whisper. Một Worker cho cả trang. */
class WhisperClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private listeners = new Set<(p: LoadProgress) => void>();

  private ensure(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('./whisperWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const m = ev.data;
      if ('type' in m) { this.listeners.forEach((l) => l({ loadedBytes: m.loadedBytes, totalBytes: m.totalBytes })); return; }
      const p = this.pending.get(m.id);
      if (!p) return;
      this.pending.delete(m.id);
      if (m.ok) p.resolve(m.result);
      else p.reject(new SpeechError(m.kind, m.message));
    };
    w.onerror = (ev) => {
      // Worker chết (thường do thiếu bộ nhớ): báo lỗi cho mọi việc đang chờ, lần sau tạo Worker mới.
      ev.preventDefault();
      this.pending.forEach((p) => p.reject(new SpeechError('unknown', ev.message)));
      this.pending.clear();
      this.worker?.terminate();
      this.worker = null;
    };
    this.worker = w;
    // Báo cho Worker địa chỉ gốc của trang để tìm thư mục ort/ (tin nhắn đầu tiên, Worker xử lý theo thứ tự).
    const appBase = new URL(import.meta.env.BASE_URL, location.href).href;
    w.postMessage({ id: 0, type: 'init', appBase } as WorkerRequest);
    return w;
  }

  call<T>(req: Req, transfer: Transferable[] = []): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.ensure().postMessage({ ...req, id } as WorkerRequest, transfer);
    });
  }

  onProgress(l: (p: LoadProgress) => void): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

async function pcm16k(wav: Blob): Promise<Float32Array> {
  const { samples, sampleRate } = await readWav(wav);
  if (sampleRate !== 16000) throw new SpeechError('unknown', `cần âm thanh 16 kHz, nhận ${sampleRate}`);
  return samples;
}

export function createLocalSpeech(client = new WhisperClient()): SpeechService {
  return {
    async checkKey() { /* chấm trên máy không cần khoá */ },

    async prepare(onProgress) {
      const off = onProgress ? client.onProgress(onProgress) : () => {};
      try { await client.call<null>({ type: 'load' }); } finally { off(); }
    },

    async transcribe(wav): Promise<RawPhrase[]> {
      const samples = await pcm16k(wav);
      const chunks = await client.call<WhisperChunk[]>({ type: 'transcribe', pcm: samples.slice() });
      const sentences = chunksToSentences(chunks, samples.length / 16000);
      const speakers = assignSpeakers(sentences, samples, 16000);
      return sentences.map((s, i) => ({
        speaker: speakers[i],
        startMs: Math.round(s.startSec * 1000),
        endMs: Math.round(s.endSec * 1000),
        text: s.text,
        words: s.words.map((w) => ({ text: w.text, startMs: Math.round(w.startSec * 1000), endMs: Math.round(w.endSec * 1000) })),
      }));
    },

    async assess(wav, referenceText): Promise<AssessmentResult> {
      const samples = await pcm16k(wav);
      const pauses = countLongPauses(samples, 16000);
      const tokens = await client.call<TokenProb[]>({ type: 'score', pcm: samples.slice(), text: referenceText });
      return scoreFromTokenProbs(referenceText, tokens, pauses);
    },
  };
}
