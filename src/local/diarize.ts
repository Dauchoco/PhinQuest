import { VOICE_THRESHOLD } from '../audio/voice';

const FRAME_SEC = 0.02;
const MIN_PAUSE_SEC = 0.6;
const MIN_F0 = 70;
const MAX_F0 = 400;
/** Hai nhóm cách nhau ít hơn chừng này nửa cung thì coi là không phân biệt được. */
const MIN_SEMITONES_APART = 2.5;

function rms(x: Float32Array, from: number, to: number): number {
  let s = 0;
  for (let i = from; i < to; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, to - from));
}

/** Cao độ của một khung bằng tự tương quan chuẩn hoá; null nếu không rõ. */
function framePitch(x: Float32Array, from: number, len: number, sr: number): number | null {
  const minLag = Math.floor(sr / MAX_F0);
  const maxLag = Math.ceil(sr / MIN_F0);
  if (from + len + maxLag > x.length) return null;
  let e0 = 0;
  for (let i = 0; i < len; i++) e0 += x[from + i] * x[from + i];
  if (e0 === 0) return null;
  const corr: number[] = [];
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0;
    let e1 = 0;
    for (let i = 0; i < len; i++) { c += x[from + i] * x[from + i + lag]; e1 += x[from + i + lag] * x[from + i + lag]; }
    corr.push(c / Math.sqrt(e0 * e1 || 1));
  }
  const best = Math.max(...corr);
  if (best < 0.6) return null;
  // Lấy đỉnh đầu tiên gần bằng đỉnh cao nhất, tránh nhầm sang bội số (nửa cao độ)
  let idx = corr.findIndex((c) => c >= best * 0.9);
  while (idx + 1 < corr.length && corr[idx + 1] > corr[idx]) idx++; // leo lên đúng đỉnh
  // nội suy parabol quanh đỉnh cho chính xác hơn một mẫu
  let shift = 0;
  if (idx > 0 && idx + 1 < corr.length) {
    const a = corr[idx - 1], b = corr[idx], c = corr[idx + 1];
    const d = a - 2 * b + c;
    if (d !== 0) shift = (0.5 * (a - c)) / d;
  }
  return sr / (minLag + idx + shift);
}

/** Cao độ trung vị (Hz) của các khung có tiếng; null nếu không có khung nào. */
export function estimatePitch(x: Float32Array, sr: number, from = 0, to = x.length): number | null {
  const len = Math.round(0.04 * sr);
  const hop = Math.round(0.02 * sr);
  const found: number[] = [];
  for (let s = from; s + len <= to; s += hop) {
    if (rms(x, s, s + len) < VOICE_THRESHOLD) continue;
    const p = framePitch(x, s, len, sr);
    if (p !== null) found.push(p);
    if (found.length >= 60) break; // đủ để lấy trung vị, đỡ tốn thời gian
  }
  if (found.length === 0) return null;
  found.sort((a, b) => a - b);
  return found[Math.floor(found.length / 2)];
}

/**
 * Đoán người nói cho từng câu (1 hoặc 2): chia hai nhóm theo cao độ giọng.
 * Người nói câu đầu là 1. Hai nhóm quá giống nhau → xen kẽ 1, 2, 1, 2.
 */
export function assignSpeakers(segments: { startSec: number; endSec: number }[], pcm: Float32Array, sr: number): number[] {
  if (segments.length === 0) return [];
  const alternate = segments.map((_, i) => (i % 2 === 0 ? 1 : 2));
  const pitch = segments.map((s) => {
    const p = estimatePitch(pcm, sr, Math.max(0, Math.floor(s.startSec * sr)), Math.min(pcm.length, Math.ceil(s.endSec * sr)));
    return p === null ? null : 12 * Math.log2(p / 100); // nửa cung so với 100 Hz
  });
  const known = pitch.filter((p): p is number => p !== null);
  if (known.length < 2) return alternate;

  // 2-means trên một chiều
  let c1 = Math.min(...known);
  let c2 = Math.max(...known);
  for (let it = 0; it < 20; it++) {
    const g1 = known.filter((p) => Math.abs(p - c1) <= Math.abs(p - c2));
    const g2 = known.filter((p) => Math.abs(p - c1) > Math.abs(p - c2));
    if (g1.length === 0 || g2.length === 0) break;
    c1 = g1.reduce((a, b) => a + b, 0) / g1.length;
    c2 = g2.reduce((a, b) => a + b, 0) / g2.length;
  }
  if (Math.abs(c2 - c1) < MIN_SEMITONES_APART) return alternate;

  const firstKnown = pitch.find((p): p is number => p !== null)!;
  const firstIsC1 = Math.abs(firstKnown - c1) <= Math.abs(firstKnown - c2);
  const out: number[] = [];
  for (let i = 0; i < pitch.length; i++) {
    const p = pitch[i];
    if (p === null) { out.push(i === 0 ? 1 : out[i - 1] === 1 ? 2 : 1); continue; }
    const inC1 = Math.abs(p - c1) <= Math.abs(p - c2);
    out.push(inC1 === firstIsC1 ? 1 : 2);
  }
  // Nếu câu đầu không đo được cao độ, đảm bảo câu đầu vẫn là 1
  if (out[0] !== 1) return out.map((s) => (s === 1 ? 2 : 1));
  return out;
}

/** Đếm chỗ ngập ngừng: khoảng lặng ≥ 0,6 s nằm giữa hai đoạn có tiếng. */
export function countLongPauses(pcm: Float32Array, sr: number): number {
  const len = Math.round(FRAME_SEC * sr);
  const voiced: boolean[] = [];
  for (let s = 0; s + len <= pcm.length; s += len) voiced.push(rms(pcm, s, s + len) > VOICE_THRESHOLD);
  const first = voiced.indexOf(true);
  const last = voiced.lastIndexOf(true);
  if (first < 0) return 0;
  const minFrames = Math.round(MIN_PAUSE_SEC / FRAME_SEC);
  let count = 0;
  let run = 0;
  for (let i = first; i <= last; i++) {
    if (!voiced[i]) run++;
    else { if (run >= minFrames) count++; run = 0; }
  }
  return count;
}
