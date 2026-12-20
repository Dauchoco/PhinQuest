# Cắt một video thành nhiều bài — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang "Thêm bài" có thanh thời gian để cắt một file thành nhiều đoạn (chuột + phím S), mỗi đoạn không bị bỏ thành một bài nháp.
**Architecture:** Logic vạch cắt/đoạn là hàm thuần (`src/lesson/cuts.ts`); tạo nhiều bài là vòng lặp gọi `importVideo` (`importSegments`); giao diện là `CutTimeline` + trang `AddVideoPage`.
**Tech Stack:** React 18 + TS, Vitest, Playwright.
**Spec:** docs/superpowers/specs/2026-12-20-cat-video-thanh-nhieu-bai-design.md

## Global Constraints
- Chữ tiếng Việt. Phím tắt: S cắt, ← / → 1 giây, Space phát/dừng, Delete xoá vạch đang chọn; bỏ qua khi đang gõ trong input/textarea/select.
- Mỗi đoạn: tối đa 15 phút (MAX_RANGE_SEC), tối thiểu 3 giây. File gốc tối đa 60 phút (giữ).
- Tên mặc định: "<tên file bỏ đuôi> – phần N" (N đếm cả đoạn bị bỏ, theo thứ tự trên thanh); 1 đoạn duy nhất thì tên = tên file như cũ.
- Không đổi cấu trúc dữ liệu lưu.

## Review Focus
1. Cắt quá sát vạch cũ hoặc sát đầu/cuối (< 0,5 giây) → bỏ qua, không tạo đoạn rỗng (Task 1).
2. Kéo vạch qua vạch bên cạnh → bị chặn lại, thứ tự giữ nguyên (Task 1).
3. Một đoạn lỗi (không có lời) giữa chừng → các đoạn khác vẫn tạo; màn kết quả báo đoạn lỗi (Task 2).
4. Huỷ giữa chừng → bài đã xong giữ, bài đang làm bỏ, video không bị xoá khi còn bài dùng (Task 2).
5. Phím S khi đang gõ tên đoạn → không cắt (Task 3 e2e).

---

### Task 1: Logic vạch cắt và đoạn
**Files:** Create `src/lesson/cuts.ts`, Test `tests/unit/cuts.test.ts`
**Produces:**
```ts
export interface SegMeta { name: string | null; skipped: boolean }   // name null = dùng tên mặc định
export interface CutState { cuts: number[]; segs: SegMeta[] }        // segs.length === cuts.length + 1, cuts tăng dần
export const MIN_SEGMENT_SEC = 3; export const CUT_GAP_SEC = 0.5;
export function initialCuts(): CutState
export function addCut(s: CutState, t: number, duration: number): CutState          // tách đoạn chứa t; đoạn mới bên phải: name null, skipped như đoạn bị tách
export function moveCut(s: CutState, i: number, t: number, duration: number): CutState  // kẹp giữa hai bên ± CUT_GAP_SEC
export function removeCut(s: CutState, i: number): CutState                          // gộp đoạn i và i+1, giữ meta đoạn i
export function setSegMeta(s: CutState, i: number, p: Partial<SegMeta>): CutState
export interface Segment { index: number; start: number; end: number; name: string; skipped: boolean; problem: string | null }
export function segmentsOf(s: CutState, duration: number, fileBase: string): Segment[]  // problem: '>15 phút' / '<3 giây' (chỉ đoạn không bị bỏ)
```
- [ ] Tests (FAIL trước): addCut tách đúng, sắp tăng dần, bỏ qua khi cách vạch/đầu/cuối < 0,5 s; moveCut kẹp; removeCut gộp giữ meta trái; tên mặc định "Bài – phần 2", 1 đoạn → "Bài"; tên tự đặt giữ khi cắt đoạn khác; problem cho đoạn 2 giây và đoạn 16 phút, null khi đoạn đó bị bỏ.
- [ ] Cài đặt → PASS → commit.

### Task 2: Tạo nhiều bài
**Files:** Modify `src/lesson/importVideo.ts`; Test `tests/unit/importVideo.test.ts`
**Produces:** `importVideo(..., deps)` nhận thêm `deps.title?: string`;
```ts
export interface SegmentJob { start: number; end: number; title: string }
export interface SegmentResult { title: string; lessonId: string | null; error: string | null }
export async function importSegments(file: File, jobs: SegmentJob[], onProgress: (i: number, stage: ImportStage) => void,
  signal: AbortSignal, deps?: ImportDeps): Promise<SegmentResult[]>
```
Lần lượt từng đoạn; lỗi một đoạn → ghi `error`, làm tiếp; huỷ → ném ImportError('Đã huỷ.') sau khi giữ các bài đã xong (bài đang làm bị importVideo tự dọn). Đọc tiếng từng đoạn riêng (Ruling: không giữ cả file đã giải mã trong bộ nhớ suốt lúc nghe).
- [ ] Tests (FAIL trước): 2 đoạn → 2 bài nháp đúng tên/khoảng, 1 video; đoạn giữa không có lời → kết quả có error, 2 bài còn lại tạo; huỷ sau bài 1 → ném 'Đã huỷ.', còn đúng 1 bài và video còn.
- [ ] Cài đặt → PASS → commit.

### Task 3: Thanh thời gian và trang Thêm bài
**Files:** Create `src/ui/parent/CutTimeline.tsx`; Modify `src/ui/parent/AddVideoPage.tsx`, `src/styles.css`, `tests/e2e/helpers.ts` (importLesson dùng thanh cắt), `tests/e2e/add-video.spec.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/real-ui.spec.ts`, `scripts/screenshots.ts`.
**Consumes:** Task 1, Task 2.
- CutTimeline props: `duration, current, state, selected, onSeek(t), onHover(t|null), onMoveCut(i,t), onSelectCut(i|null), onRemoveCut(i)`; vạch hover có giờ; vạch cắt kéo được (pointer capture) có nút ×; đoạn bị bỏ tô mờ; testid `cut-timeline`, vạch `cut-<i>`.
- AddVideoPage: bỏ ô Từ/Đến; nút "✂ Cắt tại đây (S)"; danh sách đoạn (ô tên aria-label "Tên đoạn N", giờ, độ dài, "▶ Nghe thử", ô "Bỏ đoạn này", lỗi); nút "Tạo N bài" (N=1 → "Tạo bài"), khoá khi có lỗi hoặc N=0; khi chạy: "Đang làm bài i/N: <tên>" + các bước; xong 1 bài → trang cài đặt bài; nhiều bài → màn "Đã tạo N bài" (link "Mở để kiểm tra" từng bài, đoạn lỗi kèm lý do).
- [ ] e2e (FAIL trước): đưa chuột lên thanh ở 40% rồi nhấn S → 2 đoạn; tua video đến 2 s, chuột ngoài thanh, nhấn S → 3 đoạn; gõ "s" trong ô tên không cắt; bỏ đoạn 1; nút "Tạo 2 bài" → màn "Đã tạo 2 bài", DB có 2 bài nháp đúng tên/khoảng; bấm vạch + Delete xoá vạch; đoạn quá 15 phút không thử được (video mẫu ngắn) → để unit.
- [ ] Cập nhật helpers/smoke/real-ui/screenshots sang thanh cắt; cài đặt → PASS → commit.

### Task 4: Hướng dẫn, kiểm tra toàn bộ, duyệt, đưa lên
- [ ] GuidePage mục Thêm bài: cách cắt (chuột + S, kéo vạch, Delete, Bỏ đoạn này, Tạo N bài, 15 phút mỗi đoạn); chạy screenshots + guide-pdf.
- [ ] tsc + vitest + playwright toàn bộ; người duyệt độc lập; sửa Critical/Important; push main; CI xanh.
