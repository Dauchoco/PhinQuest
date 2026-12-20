# Tóm tắt cho mẹ và chỉnh mức chấm — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thẻ Tóm tắt đầu trang Thống kê; mức "Dễ" và xem điểm thật của con ở trang Cách tính; sao tính theo mốc đạt.

**Architecture:** Tính toán thuần trong `src/scoring/formula.ts` và `src/scoring/stats.ts` (kiểm thử đơn vị); giao diện chỉ hiển thị.

**Tech Stack:** React 18 + TS, Vitest + Testing Library, Playwright.

**Spec:** docs/superpowers/specs/2026-12-20-tom-tat-va-muc-cham-design.md

## Global Constraints
- Chữ giao diện tiếng Việt, gọi bé là "con", gọi chị là "mẹ".
- Không đổi cấu trúc dữ liệu lưu (IndexedDB, bản sao lưu).
- Mức "Dễ (bé mới tập)": như "Mới bắt đầu", mốc đạt 55.
- Với mốc 70, sao giữ đúng ngưỡng cũ 40/55/70/85.

## Review Focus
1. Mốc đạt 0 hoặc 100 → starsFor không chia cho 0, không ra ngoài 1..5 (test ở Task 1).
2. Câu khó nhất có lượt "chờ chấm" → bỏ qua lượt chưa chấm (test ở Task 2).
3. Câu đã bị xoá khỏi bài → không chọn làm câu khó nhất (không có chữ/thời điểm để phát mẫu) (test ở Task 2).
4. Lượt gần nhất không còn bản ghi → không hiện nút Nghe (Task 3, theo recordingId).
5. Con chưa có lượt nào được chấm → trang Cách tính ghi "chưa có lượt nào" thay vì 0/0 (test ở Task 4).

---

### Task 1: Sao theo mốc đạt, mức "Dễ"
**Files:** Modify `src/scoring/formula.ts`, `src/ui/kid/ResultPanel.tsx`; Test `tests/unit/formula.test.ts`
**Interfaces — Produces:** `starsFor(score: number, threshold = 70): 1|2|3|4|5`; `PRESETS.easy: ScoreFormula`.
- [ ] Test: `[39,40,54,55,69,70,84,85,100].map(s=>starsFor(s,70))` = `[1,2,2,3,3,4,4,5,5]`; với mốc 55: `starsFor(55,55)=4`, `starsFor(54,55)=3`, `starsFor(78,55)=5` (55+22.5=77.5), `starsFor(77,55)=4`, `starsFor(31,55)=1`, `starsFor(32,55)=2` (55·4/7≈31.4); mốc 0: `starsFor(0,0)=4`, `starsFor(50,0)=5`; mốc 100: `starsFor(99,100)=3`, `starsFor(100,100)=5`. `PRESETS.easy.passThreshold=55`, còn lại bằng beginner.
- [ ] Chạy, thấy FAIL. Cài đặt: ≥ mốc → 5 nếu score ≥ mốc+(100−mốc)/2 (mốc 100 thì 5), ngược lại 4; dưới mốc: < mốc·4/7 → 1, < mốc·11/14 → 2, còn lại 3. ResultPanel gọi `starsFor(score, formula.passThreshold)`.
- [ ] Chạy PASS, commit.

### Task 2: Số liệu tóm tắt
**Files:** Modify `src/scoring/stats.ts`; Test `tests/unit/stats.test.ts`
**Interfaces — Produces:**
`quickSummary(attempts: Attempt[], sentences: Sentence[], f: ScoreFormula, key: RangeKey, now: number): QuickSummary` với
`QuickSummary = { tries: number; sessions: number; passedSentences: number; hardest: { sentence: Sentence; best: number; tries: number; kid: Attempt | null } | null; words: string[]; latest: Attempt | null }`.
- [ ] Tests: đếm `tries` = số lượt trong khoảng (cả chờ chấm); `sessions`, `passedSentences` bằng `summarize`; hardest = câu có ≥2 lượt đã chấm trong khoảng, điểm tốt nhất thấp nhất, hoà thì nhiều lượt hơn; bỏ câu chỉ 1 lượt, bỏ lượt chờ chấm, bỏ câu không còn trong `sentences`; `kid` = lượt mới nhất của câu đó có `recordingId`; `words` = 3 từ đầu của `troubleWords` trong khoảng; `latest` = lượt mới nhất trong khoảng; khoảng trống → tries 0, hardest null, latest null.
- [ ] FAIL → cài đặt → PASS, commit.

### Task 3: Thẻ Tóm tắt ở trang Thống kê
**Files:** Modify `src/ui/parent/DashboardPage.tsx`, `src/styles.css` nếu cần; Test `tests/e2e/dashboard.spec.ts`
**Interfaces — Consumes:** `quickSummary` (Task 2), `playClip`, `getVideo`, `getRecording`.
- [ ] Test e2e (thêm vào dashboard.spec): thẻ có tiêu đề "Tóm tắt", chữ "con luyện", "lượt", và "Câu khó nhất" khi có dữ liệu; nút "🔈 Giọng mẫu", "🎤 Giọng con".
- [ ] FAIL → cài đặt thẻ ngay dưới hàng tiêu đề: "{Tuần này|Tháng này|Từ trước đến nay} con luyện **N buổi**, nói **M lượt**, đạt **K câu**." ; "Câu khó nhất: “…” (tốt nhất X%)" + 2 nút; "Từ hay sai: a, b, c"; "Lượt gần nhất: “…” — X% | chờ chấm" + "▶ Nghe" nếu có recordingId; trống → "Tuần này con chưa luyện." / "Tháng này con chưa luyện." / "Con chưa luyện bài nào." Giọng mẫu phát đoạn `startSec..endSec` của câu trong video bài đó.
- [ ] PASS, commit.

### Task 4: Trang Cách tính: mức Dễ, điểm 10 lượt gần nhất; Hướng dẫn
**Files:** Modify `src/ui/parent/ScoringSettingsPage.tsx`, `src/ui/guide/GuidePage.tsx`; Test `tests/unit/scoringSettings.test.tsx`
**Interfaces — Consumes:** `PRESETS.easy` (Task 1).
- [ ] Tests: chọn "Dễ (bé mới tập)" → ô mốc đạt 55, Lưu → lưu formula bằng PRESETS.easy; có 10 lượt đã chấm (accuracy 50..95, completeness 100, cách tính mặc định) → hiện "con đạt X/10 lượt", đổi mốc → X đổi theo; chưa có lượt nào → "Con chưa có lượt nào được chấm".
- [ ] FAIL → cài đặt: thêm option "Dễ (bé mới tập)" trong select (thứ tự: Dễ, Mới bắt đầu, Nâng cao); khối "Điểm thật của con" liệt kê điểm 10 lượt đã chấm gần nhất theo `draft` và dòng "Với mốc này, con đạt X/N lượt." Thay đoạn ví dụ câu gần nhất bằng khối này. Hướng dẫn: sửa đoạn tip thành "Tuần đầu cho con nói vài bài, rồi vào Cách tính điểm xem điểm thật của con (10 lượt gần nhất) để chọn mốc đạt; con hay bị chấm thấp thì chọn mức Dễ." và nêu mặc định 70, mức Dễ 55.
- [ ] PASS, chạy toàn bộ tsc + vitest + playwright, tạo lại PDF hướng dẫn nếu chữ đổi, commit.
