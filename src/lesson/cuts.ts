import { MAX_RANGE_SEC } from './importVideo';

/** Thông tin một đoạn giữa hai vạch cắt. name null = dùng tên mặc định. */
export interface SegMeta { name: string | null; skipped: boolean }
/** Các vạch cắt (giây, tăng dần) và thông tin từng đoạn: segs.length === cuts.length + 1. */
export interface CutState { cuts: number[]; segs: SegMeta[] }

export const MIN_SEGMENT_SEC = 3;
/** Vạch cắt phải cách vạch khác và cách đầu/cuối video ít nhất chừng này. */
export const CUT_GAP_SEC = 0.5;

export interface Segment { index: number; start: number; end: number; name: string; skipped: boolean; problem: string | null }

export function initialCuts(): CutState {
  return { cuts: [], segs: [{ name: null, skipped: false }] };
}

export function addCut(s: CutState, t: number, duration: number): CutState {
  if (t < CUT_GAP_SEC || t > duration - CUT_GAP_SEC) return s;
  if (s.cuts.some((c) => Math.abs(c - t) < CUT_GAP_SEC)) return s;
  const i = s.cuts.filter((c) => c < t).length; // đoạn đang chứa t
  const cuts = [...s.cuts.slice(0, i), t, ...s.cuts.slice(i)];
  const segs = [...s.segs.slice(0, i + 1), { name: null, skipped: s.segs[i].skipped }, ...s.segs.slice(i + 1)];
  return { cuts, segs };
}

export function moveCut(s: CutState, i: number, t: number, duration: number): CutState {
  if (i < 0 || i >= s.cuts.length) return s; // vạch đã biến mất (vd. vừa hoàn tác giữa lúc kéo)
  const lo = (i > 0 ? s.cuts[i - 1] : 0) + CUT_GAP_SEC;
  const hi = (i < s.cuts.length - 1 ? s.cuts[i + 1] : duration) - CUT_GAP_SEC;
  const cuts = [...s.cuts];
  cuts[i] = Math.min(hi, Math.max(lo, t));
  return { ...s, cuts };
}

/** Xoá vạch i: gộp đoạn i và i+1. Tên lấy đoạn trái (trái chưa đặt thì lấy phải); chỉ bỏ khi cả hai đều bỏ. */
export function removeCut(s: CutState, i: number): CutState {
  const left = s.segs[i];
  const right = s.segs[i + 1];
  const merged: SegMeta = { name: left.name?.trim() ? left.name : right.name, skipped: left.skipped && right.skipped };
  return { cuts: s.cuts.filter((_, k) => k !== i), segs: [...s.segs.slice(0, i), merged, ...s.segs.slice(i + 2)] };
}

export function setSegMeta(s: CutState, i: number, p: Partial<SegMeta>): CutState {
  return { ...s, segs: s.segs.map((m, k) => (k === i ? { ...m, ...p } : m)) };
}

export function segmentsOf(s: CutState, duration: number, fileBase: string): Segment[] {
  const bounds = [0, ...s.cuts, duration];
  const many = s.segs.length > 1;
  return s.segs.map((m, i) => {
    const start = bounds[i];
    const end = bounds[i + 1];
    const len = end - start;
    const problem = m.skipped ? null
      : len < MIN_SEGMENT_SEC ? `Đoạn này ngắn quá (dưới ${MIN_SEGMENT_SEC} giây). Hãy bỏ đoạn này hoặc xoá bớt vạch cắt.`
      : len > MAX_RANGE_SEC ? 'Đoạn này dài hơn 15 phút. Hãy cắt thêm cho ngắn lại.'
      : null;
    const name = m.name?.trim() || (many ? `${fileBase} – phần ${i + 1}` : fileBase);
    return { index: i, start, end, name, skipped: m.skipped, problem };
  });
}
