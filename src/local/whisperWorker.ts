/// <reference lib="webworker" />
import { env, pipeline, Tensor, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';
import { WHISPER_APPROX_MB, WHISPER_DTYPE, WHISPER_MODEL } from './model';
import type { WorkerRequest, WorkerResponse } from './protocol';
import type { WhisperChunk } from './sentences';
import type { TokenProb } from './wordProbScore';
import type { RawPhrase } from '../azure/speechService';
import { chunksToPhrases, createProgressTracker, tokenPieces } from './workerLogic';

declare const self: DedicatedWorkerGlobalScope;
/** Thư mục file chạy mô hình (có số phiên bản), do vite.config.ts điền. */
declare const __ORT_DIR__: string;

env.allowLocalModels = false;

/** Chạy mô hình bằng file đi kèm trang (thư mục ort/ cạnh trang), không tải từ CDN ngoài. */
function useBundledRuntime(appBase: string) {
  (env.backends.onnx as { wasm: { wasmPaths: unknown } }).wasm.wasmPaths = new URL(__ORT_DIR__, appBase).href;
}

let asrPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;

const post = (m: WorkerResponse) => self.postMessage(m);

function loadAsr(): Promise<AutomaticSpeechRecognitionPipeline> {
  if (!asrPromise) {
    const progress = createProgressTracker(WHISPER_APPROX_MB * 1_000_000);
    asrPromise = (pipeline('automatic-speech-recognition', WHISPER_MODEL, {
      device: 'wasm',
      dtype: WHISPER_DTYPE,
      progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (p.status !== 'progress' || !p.file || !p.total) return;
        post({ type: 'progress', ...progress.update(p.file, p.loaded ?? 0, p.total) });
      },
    }) as Promise<AutomaticSpeechRecognitionPipeline>).catch((e) => { asrPromise = null; throw e; });
  }
  return asrPromise;
}

async function transcribe(pcm: Float32Array): Promise<RawPhrase[]> {
  const asr = await loadAsr();
  const out = (await asr(pcm, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 })) as { chunks?: WhisperChunk[] };
  return chunksToPhrases(out.chunks ?? [], pcm, 16000);
}

/** Một lượt "ép theo câu mẫu": xác suất mô hình gán cho từng mảnh của câu mẫu khi nghe tiếng bé. */
async function score(pcm: Float32Array, text: string): Promise<TokenProb[]> {
  const asr = await loadAsr();
  const { model, tokenizer, processor } = asr as unknown as {
    model: (inputs: Record<string, unknown>) => Promise<{ logits: Tensor }>;
    tokenizer: { encode(t: string, o: { add_special_tokens: boolean }): number[]; decode(ids: number[]): string; get_vocab(): Map<string, number> };
    processor: (audio: Float32Array) => Promise<{ input_features: Tensor }>;
  };
  const vocab = tokenizer.get_vocab();
  const prefix = [vocab.get('<|startoftranscript|>')!, vocab.get('<|notimestamps|>')!];
  const refIds = tokenizer.encode(' ' + text.trim(), { add_special_tokens: false });
  const ids = [...prefix, ...refIds];
  const { input_features } = await processor(pcm);
  const decoder_input_ids = new Tensor('int64', BigInt64Array.from(ids.map((i) => BigInt(i))), [1, ids.length]);
  const { logits } = await model({ input_features, decoder_input_ids });
  const [, , V] = logits.dims as number[];
  const data = logits.data as Float32Array;
  const pieces = tokenPieces(refIds, (x) => tokenizer.decode(x));
  const out: TokenProb[] = [];
  for (let t = prefix.length; t < ids.length; t++) {
    const off = (t - 1) * V; // vị trí t-1 dự đoán mảnh t
    let max = -Infinity;
    for (let v = 0; v < V; v++) if (data[off + v] > max) max = data[off + v];
    let sum = 0;
    for (let v = 0; v < V; v++) sum += Math.exp(data[off + v] - max);
    out.push({ text: pieces[t - prefix.length], prob: Math.exp(data[off + ids[t]] - max) / sum });
  }
  return out;
}

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const req = ev.data;
  try {
    if (req.type === 'init') { useBundledRuntime(req.appBase); post({ id: req.id, ok: true, result: null }); return; }
    if (req.type === 'load') { await loadAsr(); post({ id: req.id, ok: true, result: null }); return; }
    if (req.type === 'transcribe') { post({ id: req.id, ok: true, result: await transcribe(req.pcm) }); return; }
    post({ id: req.id, ok: true, result: await score(req.pcm, req.text) });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    // Nạp mô hình hỏng thì asrPromise đã bị xoá: báo lỗi "chưa tải được bộ nghe giọng nói".
    const kind = asrPromise ? 'unknown' : 'model';
    post({ id: req.id, ok: false, kind, message });
  }
};
