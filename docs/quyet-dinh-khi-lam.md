# Quyết định khi làm và việc để lại

Ghi lại các quyết định người làm đã tự đưa ra trong lúc xây trang (mỗi dòng: quyết định — lý do — cái giá nếu sai), và các lỗi nhỏ đã biết nhưng chưa sửa. Viết bằng tiếng Anh/tiếng Việt như lúc ghi.

## Quyết định (Rulings)

- - T2 DEFAULT_SETTINGS.formula ↔ T5 PRESETS.beginner: T2 needs value before T5 exists. Ruling: T2 creates src/scoring/formula.ts holding only PRESETS; T5 adds the functions to the same file — avoids duplicate values — cost if wrong: none.
- - T4 SpeechError ↔ T10 scoreAndSave: plan lists quota/network/bad-key→pending, silent on 'unknown'/'no-speech'. Ruling: every SpeechError except 'no-speech' → attempt 'pending'; 'no-speech' (Azure heard nothing) → same as recorder no-speech, no attempt saved — spec says never lose a kid's attempt to service errors — cost if wrong: pending attempts that never succeed stay pending (visible in banner).
- - Task 1: Ruling: Task 1 (Azure spike) needs a real key the user is creating now — run Tasks 2–13 first against the mock SpeechService and implement azureSpeech.ts from Microsoft docs, then run Task 1 and adjust azureSpeech.ts before Task 14 — only azureSpeech.ts depends on the spike; the Speech SDK path works in browsers regardless — cost if wrong: rework of azureSpeech.ts (one file), or if both Azure paths fail the web approach must be revisited with the user.
- - Task 2: Ruling: Vite 8 + @vitejs/plugin-react 6 (not Vite 6) and @playwright/test 1.63 — plugin's peer needs Vite 8; Playwright must match the preinstalled Chromium 1243 — cost if wrong: none expected.
- - Task 2: Ruling: added closeAppDb(), deleteVideo(), listVideoIds() to db.ts beyond the plan's list — needed by tests, Task 8 cleanup and Task 11 visibleLessons — cost if wrong: none.
- - Task 4: Ruling: fixtures transcribe-sample.json / assess-sample.json written from Microsoft's documented formats, not real responses (Task 1 deferred) — replace after Task 1 — cost if wrong: parse functions need adjusting.
- - Task 4: Ruling: added pure parseFastTranscription(json) and registerRealSpeechService(loader) (real SDK lazy-loaded so tests never import it) — cost if wrong: none.
- - Task 4: Ruling: sentence split aligns phrase.text tokens with words by index (Azure word texts may lack punctuation); when counts differ the whole phrase becomes one sentence keeping raw word timings — cost if wrong: occasional unsplit multi-sentence rows the parent splits by hand.
- - Task 7: Ruling: extracted KeyForm (shared by setup and Khoá Azure page); backupDue lives in src/db/backupDue.ts (pure, used by ParentLayout now; Task 13 re-exports) — cost if wrong: none.
- - Task 7: Ruling: BrowserGate shows advice with a 'Vẫn dùng thử' escape instead of hard-blocking — spec says 'hiện thông báo khuyên dùng', not block — cost if wrong: someone may use Firefox and hit bugs.
- - Task 7: Ruling: e2e mock is installed by main.tsx when window.__mockSpeechConfig is set (tiny test hook ships in production; inert unless a test sets it) — cost if wrong: none for users.
- - Task 7: Ruling: e2e setup.spec passed on first run because the UI was written before it (unit KeyForm tests were RED first) — cost if wrong: e2e may be weaker evidence.
- - Task 8: Ruling: importVideo takes optional deps {decode, saveVideo, captureCover} for tests; cover helpers (DEFAULT_COVER, moveCover, resizeCover) live in src/lesson/cover.ts instead of ui/common/SubtitleCoverBox.tsx so the lesson layer can use them — cost if wrong: none.
- - Task 8: Ruling: transcription always uses en-US regardless of lesson accent (accent only matters for scoring) — cost if wrong: slightly worse British-accent transcripts, fixable in editor.
- - Task 8: Ruling: added src/lesson/time.ts (parseTime/formatTime, TDD) for the m:ss fields — cost if wrong: none.
- - Task 8: Ruling: 'lesson not in kid library' half of the add-video e2e is asserted via IndexedDB status='draft' now; the library check moves to Task 11's e2e (library was a placeholder) — cost if wrong: none.
- - Task 9: Ruling: cover.ts functions were written in Task 8 before subtitleCover.test.ts existed (test passed on first run) — TDD order slipped for 2 tiny pure functions — cost if wrong: weaker evidence for those two.
- - Task 9: Ruling: SegmentPlayer gets its own control bar (play/seek/time) and a snapshot() method beyond the plan, because the cover box would sit on top of native controls and the editor needs 'đặt tại đây' + cover image — cost if wrong: none.
- - Task 9: Ruling: speaker chip cycles A↔B (or through all speakers when >2) — cost if wrong: none.
- - Task 10: Ruling: retryPending deletes an attempt when Azure says no-speech on retry, and stops at the first service error (no hammering) — added db.deleteAttempt — cost if wrong: a rare attempt vanishes from stats.
- - Task 10: Ruling: added pure src/lesson/wordAlign.ts (TDD) to map Azure word scores onto the sentence's own words; word playback only when timings match token count — cost if wrong: some words not clickable.
- - Task 10: Ruling: Part 1 status dots/review use only mode='practice' attempts (role-play has its own progress) — cost if wrong: a sentence passed in role-play still shows orange in Part 1.
- - Task 10: Ruling: shared kid hooks useLessonData/useSpeak and ResultPanel (reused by Task 11) — cost if wrong: none.
- - Task 10: Ruling: mic-variant e2e split into practice-silent.spec.ts / practice-mic-blocked.spec.ts (Playwright forbids launchOptions per describe) — cost if wrong: none.
- - Task 10: Ruling: main.tsx retries pending scoring 3 s after load and on 'online' — cost if wrong: none.
- Task 11: Ruling: role choices = speakerNames keys ∪ speakers present in sentences — a named role with no lines yet must still be choosable (test lesson has only A lines) — cost if wrong: kid can pick a role with no lines; role-play then just plays the whole video and ends.
- Task 11: Ruling: role-play speak step auto-starts the mic (like practice) and shows the previous partner line in quotes above the kid's line — spec 7.6 says "hiện chữ của B"; partner context helps a 6-year-old — cost if wrong: a little extra text.
- Task 11: Ruling: TDD slip — roleplay.spec.ts e2e written after RolePlayPage (unit tests for rolePlay.ts and LibraryPage were RED first) — cost: the e2e never seen failing.
- Task 12: Ruling: "passed" counts (summary.passedSentences, lessonTable.passed) use practice-mode attempts only — matches the kid's Part 1 pass marker and library progress bar — cost if wrong: a sentence passed only in role-play isn't counted.
- Task 12: Ruling: troubleWords skips errorType 'Insertion' and lists only words with ≥1 red — inserted words aren't in the reference; zero-wrong rows are noise — cost if wrong: none significant.
- Task 12: Ruling: dailySeries/componentSeries run from range start (or first attempt for 'all') to today, one row per local day — cost if wrong: a very long 'all' range gives a dense x-axis (minTickGap thins ticks).
- Task 12: Ruling: word/recording playback uses a shared Audio element helper (src/audio/playClip.ts) instead of a visible SegmentPlayer — only sound is needed on the dashboard — cost if wrong: none.
- Task 12: Ruling: charts are light-mode only (app has one fixed warm theme); palette slots 1–2 from dataviz defaults; "Xem dạng bảng" toggle is the table view — cost if wrong: no dark mode.
- Task 12: Ruling: dashboard e2e (tests/e2e/dashboard.spec.ts) added for the visual check and formula-recompute check — written after the page (TDD slip for the e2e only; unit tests were RED first).
- Task 13: Ruling: pending (not-yet-scored) WAVs go into both full and compact backups — they are small and without them a restored pending attempt can never be scored — cost if wrong: compact file a few hundred KB larger.
- Task 13: Ruling: 'replace' keeps this machine's azureKey/azureRegion/setupDone and takes only the formula from the file; 'merge' keeps the current formula — the key is never in the file, and merge must not overwrite the parent's current choices — cost if wrong: after merge the formula from the other machine isn't adopted.
- Task 13: Ruling: compact restore also nulls attempt.recordingId (no recordings in file); full restore nulls any recordingId/videoId whose file is missing in the zip — avoids dangling references — cost if wrong: none.
- Task 13: Ruling: backup.test.ts swaps globalThis.Blob for node:buffer Blob — jsdom Blobs don't survive fake-indexeddb's structuredClone; added tests/e2e/backup.spec.ts to prove the round-trip with real Blobs in Chromium — cost if wrong: none (e2e covers the real browser).
- Task 13: Ruling: exportBackup builds the zip in memory (fflate zipSync, video stored with level 0) — simple, and lessons are ≤15 min each — cost if wrong: a very large full backup (>1–2 GB) could run out of memory; the page then suggests the compact backup.
- Task 14: Ruling: screenshots/PDF run as Playwright specs via scripts/playwright.config.ts (npm run screenshots / guide-pdf) — reuses e2e helpers and the dev server without adding tsx — cost if wrong: none.
- Task 14: Ruling: guide screenshots use the synthetic test-pattern fixture video, not a real dialogue — no real video in the repo (copyright) — cost if wrong: guide images look technical; retake after the real Azure test if wanted.
- Task 14: Ruling: guide's Azure section uses Southeast Asia + Free F0 (from docs/huong-dan-tao-khoa-azure.md) pending Task 1 — cost if wrong: guide text must be corrected after the spike.
- Task 14: Ruling: guides now cover Azure free-trial sign-up refusal → Pay-as-you-go + Speech Free F0 (user hit 'We couldn't complete your sign-up') — cost if wrong: if F0 is unavailable on their subscription, guide must say S0 (~1 USD/audio hour).
- Ruling: kid scoring uses one teacher-forced pass only (no free decode) + energy-based pause count — ~2.6 s vs ~6 s — cost if wrong: can't tell omission from mispronunciation reliably (both red); errorType from score thresholds.
- Ruling: WASM backend only (no WebGPU) — testable here, one runtime file (~26 MB) — cost if wrong: slower on laptops with WebGPU.
- Ruling: models load from huggingface.co at runtime (browser caches); ORT wasm shipped with the app — cost if wrong: first setup needs HF reachable.
- Task 15: Ruling: speaker guess uses pitch only (2-means on semitones, ≥2.5 st apart else alternate); dropped zero-crossing rate from the plan — pitch alone split the espeak male/female dialog correctly — cost if wrong: two same-pitch speakers fall back to A/B alternation; parent fixes in editor.
- Task 15: Ruling: word tokens mapped to reference words by character offset of the decoded tokens (one WordScore per whitespace word, so alignWords colours match) — cost if wrong: none.
- Task 16: Ruling: ORT runtime files served at ort/ by a small Vite plugin (dev middleware + emitted assets); worker gets the page's base URL via an 'init' message — '?url' imports of the .mjs broke transformers.js's WASM factory preload — cost if wrong: none.
- Task 16: Ruling: real-model e2e (tests/e2e/real-local.spec.ts) runs only with E2E_REAL=1 (needs huggingface.co); text check tolerant (>80% words) because espeak+AAC causes Whisper slips — cost if wrong: CI doesn't exercise the real model.
- Task 16: Ruling: engine 'azure' only active when engine==='azure' AND a key exists; default 'local'; engine not in backups (machine-specific like the key).
- Task 17: Ruling: model download moved into AddVideoPage as a first stage ("Chuẩn bị bộ nghe giọng nói") before saving the video — a model failure then saves nothing and the progress bar is visible — cost if wrong: one extra stage row in the list.
- Task 17: Ruling: prosody checkbox shown unchecked+disabled while scoring locally, but the stored formula keeps its prosody flag — switching to Azure restores it; local components have prosody=null so the formula drops it anyway — cost if wrong: a parent may be confused why "Nâng cao" preset looks different.
- Task 17: Ruling: added tests/e2e/real-ui.spec.ts (E2E_REAL gated) and ran it with E2E_PREVIEW=1: production build downloads the model, worker and ort/ paths work, 5 sentences, speakers A,B,A,B,B — cost if wrong: none.
- Task 18: Ruling: guide keeps 8 sections — setup is §3, Azure moved verbatim to §8 "Phụ lục" plus a Step 6 (enable in app) — smoke asserts both headings and the new image — cost if wrong: none.
- Task 18: Ruling: guide-pdf script forces img loading=eager (lazy images below the fold never loaded → timeout) — cost if wrong: none.
- Task 18: Ruling: fluency hint shortened to "(ước tính)" with flexWrap nowrap, after the screenshot showed the checkbox wrapping onto its own line — cost if wrong: none.
- Final: Ruling: re-graded #6 (retryPending stops at first error), #7 (worker unusable after WASM abort), #12 (UI promises offline use) from Minor to Important — effect on parent: all later attempts never scored / every score fails until reload / false claim — cost if wrong: small extra code.
- Final: fixed #5 "Đang chấm…" without timeout — practiceSession.test "bộ chấm treo quá lâu…" RED→GREEN (60 s → pending attempt). Ruling: no silent model warm-up on kid pages — cost if wrong: first score of a session ~5 s slower.
- Final: Ruling: reviewer declined to judge child-score accuracy thresholds — stands as spec §10 + spike values; the guide tells the parent to self-test in week one — cost if wrong: scores too strict/lenient until she adjusts the pass mark.
- Final: Ruling: declined — Whisper hallucination on music/silence — the parent edits sentences in the editor — cost if wrong: extra editing.
- Final: Ruling: declined — Azure and local scores mixed in one chart after switching engine — scales differ slightly but both 0–100 on the same formula; switching is rare — cost if wrong: a visible step in the trend line.
- Final: Ruling: declined — WASM only, no WebGPU — stands (performance only) — cost if wrong: slower transcription.
- Final: Ruling: declined — full backup zip built in memory — stands from Task 13 with fallback message — cost if wrong: very large libraries need "Bản gọn".
- Final: Ruling: declined — window.__mockSpeechConfig hook in production — inert unless set by a test — cost if wrong: none for the user.
- Final: Ruling: declined — azureSpeech.ts unverified against live Azure — the engine is optional and no key exists — cost if wrong: Azure mode may need fixes if she ever gets a key.

## Lỗi nhỏ đã sửa sau (20/12/2026)

Mười lỗi nhỏ còn để lại sau lần rà soát cuối đã được sửa hết, mỗi lỗi có test thấy hỏng trước rồi mới sửa:

- #8 Âm thanh được chuyển hẳn sang Worker, không chép (test `whisperClient.test.ts` → createLocalSpeech).
- #9 Tách câu và đoán người nói chạy trong Worker, trang không bị đứng (`workerLogic.test.ts` → chunksToPhrases).
- #10 Thanh tiến độ tải bộ nghe không lùi (`workerLogic.test.ts`; kiểm thêm bằng tải thật trên bản build).
- #11 Chữ của từng mảnh câu mẫu giải mã dần từ đầu câu, ký tự nhiều byte không làm lệch từ (`workerLogic.test.ts` → tokenPieces).
- #13 Bỏ bản .wasm thừa 26 MB trong bản build; file chạy mô hình nằm trong thư mục có số phiên bản `ort/<phiên bản>/` (`ortPlugin.test.ts`; trang thật không có yêu cầu nào lỗi).
- #15 Nhãn "Giọng chấm điểm" không hứa chấm ngữ điệu khi chấm trên máy (`lessonEditor.test.tsx`).
- #16 Hết chỗ lưu khi bé nói thì báo "Chưa lưu được. Nhờ mẹ giúp nhé!" kèm lời dặn người lớn, không còn báo nhầm là lỗi micro (`useSpeak.test.tsx`).
- #17 Chọn lại video trong trang sửa bài: kiểm tra đúng file video, báo lỗi hết chỗ lưu, xoá bản video cũ nếu không bài nào dùng (`videoShare.test.ts`).
- #18 Nhiều bài từ cùng một file video chỉ lưu một bản; xoá một bài không xoá video bài khác đang dùng (`videoShare.test.ts`, `backup.test.ts`).
- Thư viện biểu đồ chỉ tải khi mở trang Thống kê: phần chính của trang từ 715 KB còn 298 KB (kiểm bằng kết quả build).
- Ảnh trong hướng dẫn dùng video minh hoạ có hai nhân vật và phụ đề in sẵn (`tests/fixtures/make-guide-video.sh`).
- Ô tích "Che phụ đề" và các ô tích có chữ dài không còn bị đẩy xuống một dòng riêng (kiểm bằng ảnh chụp).

### Quyết định trong lần sửa này

- Ruling: nhận ra "cùng một file video" bằng tên + cỡ + ngày sửa file — video lưu trước bản này không có cỡ/ngày nên không được dùng chung — cái giá nếu sai: hai file khác nhau trùng cả ba thông tin (gần như không xảy ra) thì bài sau dùng nhầm video bài trước.
- Ruling: mảnh dở của ký tự nhiều byte có chữ rỗng, cả ký tự tính cho mảnh cuối — cái giá nếu sai: điểm của từ có ký tự lạ (emoji, dấu nháy cong) hơi lệch.
- Ruling: bỏ hẳn bản .wasm Vite tự chép vì Worker luôn dùng `ort/<phiên bản>/` (đặt trước khi tạo phiên chạy) — đã kiểm bằng bộ nghe thật trên bản build, không có yêu cầu mạng nào lỗi — cái giá nếu sai: bộ nghe không chạy, sẽ lộ ngay ở bước tải.
- Ruling: CSS ô tích (`label.row` không xuống dòng) không có test tự động, kiểm bằng ảnh chụp hướng dẫn — cái giá nếu sai: một dòng chữ bị lệch.
- Ruling: video minh hoạ vẫn là hình vẽ tự tạo, không phải video người thật (không có video thật được phép dùng) — cái giá nếu sai: ảnh hướng dẫn trông đơn giản.

## Lỗi nhỏ còn để lại

Không còn.

## Lỗi tìm thấy khi rà lại lần nữa (đã sửa)

- Đang "Ôn lại câu chưa đạt" mà bấm chấm tròn của một câu → phát nhầm câu hoặc nhảy thẳng sang màn "học hết bài". Nay bấm chấm tròn luôn phát đúng câu đó.
- Bé bấm "← Thư viện" khi micro đang ghi → micro vẫn bật thêm tới 30 giây và lưu một lượt nói bé không định nói. Nay rời trang là tắt micro ngay, bỏ lượt đó.
- Bé bấm sang câu khác khi đang chấm → lượt đã lưu nhưng chấm tròn tiến độ không đổi màu cho tới khi tải lại trang. Nay tính ngay.
- Rời bài khi video còn đang nạp → video bị giữ trong bộ nhớ. Nay được trả lại.

## Cắt một video thành nhiều bài (đã duyệt lại)

- Huỷ giữa chừng khi tạo nhiều bài: hiện ngay danh sách bài đã xong (không quay lại màn cắt), để mẹ không bấm tạo lại rồi bị trùng bài.
- Đọc tiếng cả file một lần cho mọi đoạn (không giải mã lại file lớn cho mỗi đoạn).
- Đang nghe thử một đoạn mà mẹ tự tua chỗ khác thì video không tự dừng nữa.
- Thêm vạch mới thì bỏ chọn vạch cũ (Delete không xoá nhầm); giữ phím S không tạo hàng loạt vạch; kéo vạch không bị kẹt khi chuyển cửa sổ.
- Xoá vạch: đoạn gộp lấy tên đoạn trái (trái chưa đặt thì lấy phải), chỉ bị bỏ khi cả hai đều bị bỏ.

Lỗi nhỏ còn để lại:
- Video rất dài (60 phút) trên thanh rộng ~900 điểm ảnh: mỗi điểm ảnh ≈ 4 giây, cắt bằng chuột khó chính xác; dùng cách phát video tới chỗ cần rồi bấm "Cắt tại đây".
- Bấm "Mở để kiểm tra" rồi quay lại thì màn danh sách bài vừa tạo không còn (các bài vẫn ở Thống kê → Từng bài).
- Video ngắn hơn 3 giây mà không cắt: lời báo vẫn nhắc "xoá bớt vạch cắt".
