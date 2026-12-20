import type { WhisperChunk } from './sentences';
import type { TokenProb } from './wordProbScore';

export type WorkerRequest =
  | { id: number; type: 'init'; appBase: string }
  | { id: number; type: 'load' }
  | { id: number; type: 'transcribe'; pcm: Float32Array }
  | { id: number; type: 'score'; pcm: Float32Array; text: string };

export type WorkerResponse =
  | { type: 'progress'; loadedBytes: number; totalBytes: number }
  | { id: number; ok: true; result: null | WhisperChunk[] | TokenProb[] }
  | { id: number; ok: false; kind: 'model' | 'unknown'; message: string };
