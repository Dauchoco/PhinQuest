# Trang web luyện nói tiếng Anh cho bé: Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một trang web tĩnh (mở bằng Chrome/Edge trên laptop Windows) cho phụ huynh thêm video hội thoại hai người, Azure tự tách câu và chấm phát âm, bé luyện từng câu và nhập vai, phụ huynh xem thống kê; toàn bộ dữ liệu nằm trong trình duyệt.

**Architecture:** Ứng dụng một trang (SPA) React + TypeScript dựng bằng Vite, đặt trên GitHub Pages, điều hướng bằng hash (`#/...`). Dữ liệu lưu trong IndexedDB. Mọi lời gọi Azure đi qua một giao diện `SpeechService` duy nhất, có bản giả (mock) dùng cho thử tự động. Phần tính toán (chia câu, công thức điểm, thống kê, nhận biết có tiếng nói, sửa câu) là hàm thuần, có test đơn vị; màn hình có test component và vài test đầu-cuối bằng Playwright với micro giả.

**Tech Stack:** Node 22, Vite 6, React 18, TypeScript (strict), react-router-dom 6 (HashRouter), `idb`, `fflate` (zip sao lưu), `microsoft-cognitiveservices-speech-sdk`, `recharts`; Vitest + jsdom + @testing-library/react + `fake-indexeddb`; `@playwright/test`.

**Spec:** `docs/superpowers/specs/2026-12-19-luyen-noi-tieng-anh-design.md` (người thực hiện đọc cả spec lẫn kế hoạch).

## Global Constraints

- Chỉ hỗ trợ Chrome và Edge trên máy tính; trình duyệt khác → thông báo khuyên dùng Chrome/Edge.
- Toàn bộ chữ trên giao diện bằng tiếng Việt. Phía bé: câu ngắn, biểu tượng, chữ to; **không hiện con số phần trăm, không có chữ "SAI"** (chỉ sao, màu, ✔, mặt cười). Con số chỉ ở phía phụ huynh.
- Không ép bé: không khoá câu/bài, không giới hạn số lần thử; nút "Tiếp" luôn bấm được.
- Mốc đạt mặc định **70**; điểm "đạt" của câu = lần thử tốt nhất.
- Không có máy chủ riêng; dữ liệu chỉ rời máy khi gửi âm thanh đến Azure. Không ghi khoá Azure vào log, vào URL, hay vào file sao lưu.
- Bài chỉ hiện cho bé khi `status === 'ready'` (phụ huynh đã bấm "Lưu bài") **và** video có mặt.
- Mọi lỗi người dùng nhìn thấy: tiếng Việt, nói rõ cần làm gì (không hiện thông báo kỹ thuật thô).
- Giọng chấm: `'en-US' | 'en-GB'`, mặc định `'en-US'`; điểm ngữ điệu chỉ xin và chỉ dùng với `en-US`.
- **Không** gắn cờ câu dài (người dùng bỏ ý này).
- **Không** tự dừng ghi âm khi bé im lặng (người dùng bỏ ý này): micro tự bật, bé bấm "Xong" để dừng; giới hạn an toàn **30 giây** mỗi lần nói.
- Nghe chậm: tốc độ **0,75×**, giữ cao độ.
- Nhắc sao lưu khi quá **7 ngày** chưa sao lưu và có dữ liệu mới.
- Dữ liệu cũ phải đọc được ở bản mới: mọi thay đổi cấu trúc IndexedDB đi kèm nâng `DB_VERSION` và bước nâng cấp.
- Thử đầu-cuối chạy với `--trace off`. Trong container này, Playwright dùng Chromium có sẵn qua biến môi trường `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` (cấu hình đọc biến này; trên GitHub Actions thì để trống).

## Review Focus

1. **Azure hết hạn mức / khoá sai / mất mạng giữa buổi học** → lượt thử lưu dạng "chờ chấm", bé thấy "Chưa chấm được, sẽ chấm sau", không vỡ bài; phụ huynh thấy dải thông báo. *(Test ở Task 10.)*
2. **Bé không nói gì, hoặc micro bị chặn/rút ra giữa bài** → không lưu lượt thử rỗng; bé thấy "Con chưa nói gì, thử lại nhé" hoặc phụ huynh thấy cách bật lại micro. *(Test ở Task 10.)*
3. **Phụ huynh sửa chữ/xoá câu sau khi bé đã luyện** → lượt thử cũ giữ `sentenceText` cũ, thống kê vẫn đúng, nút nghe từng từ ẩn với câu đã sửa chữ. *(Test ở Task 6 và Task 12.)*
4. **File quá lớn, đoạn quá dài, hay trình duyệt hết chỗ lưu** (`QuotaExceededError`) khi thêm video → thông báo tiếng Việt, không để lại bài dở dang hỏng. *(Test ở Task 8.)*
5. **Khôi phục bản sao lưu "Gọn" (không kèm video) hoặc khôi phục đè lên dữ liệu đang có** → bài thiếu video bị ẩn khỏi thư viện của bé cho đến khi phụ huynh chọn lại file; kết quả cũ không bị nhân đôi khi "gộp". *(Test ở Task 13.)*

---

## Cấu trúc file

```
luyen-noi-tieng-anh/
  package.json  vite.config.ts  tsconfig.json  index.html  playwright.config.ts
  .github/workflows/deploy.yml
  src/
    main.tsx  App.tsx  version.ts
    db/schema.ts        kiểu dữ liệu dùng chung
    db/db.ts            mở IndexedDB, nâng cấp, đọc/ghi
    db/backup.ts        xuất/nhập file sao lưu (zip)
    audio/wav.ts        mã hoá WAV PCM16
    audio/decode.ts     lấy âm thanh một đoạn video → PCM 16 kHz mono
    audio/voice.ts      nhận biết đoạn ghi có tiếng nói hay không (hàm thuần)
    audio/recorder.ts   ghi âm từ micro (PCM cho Azure + opus để lưu)
    azure/speechService.ts  giao diện SpeechService + chọn bản thật/bản giả
    azure/azureSpeech.ts    bản thật (theo kết quả Task 1)
    azure/mockSpeech.ts     bản giả cho test
    lesson/segment.ts   kết quả nhận giọng → danh sách câu
    lesson/edit.ts      tách/gộp/xoá/đổi người nói/nhích thời gian
    scoring/formula.ts  công thức độ chính xác, sao, màu từ, mức có sẵn
    scoring/stats.ts    số liệu cho bảng thống kê
    ui/common/          SegmentPlayer, SubtitleCoverBox, WordResult, Stars, MicIndicator, Banner
    ui/setup/           SetupPage (lần đầu, khoá, micro), BrowserGate
    ui/parent/          ParentLayout, AddVideoPage, LessonEditorPage, ScoringSettingsPage, DashboardPage, BackupPage, KeySettingsPage
    ui/kid/             LibraryPage, PracticePage, RolePlayPage
    ui/guide/           GuidePage (nội dung hướng dẫn)
  tests/unit/…  tests/e2e/…  tests/fixtures/make-fixtures.sh
  scripts/screenshots.ts  scripts/guide-pdf.ts
```

Tuyến đường (hash): `#/` thư viện bé · `#/hoc/:lessonId/tung-cau` · `#/hoc/:lessonId/nhap-vai/:speaker` · `#/thiet-lap` · `#/me` thống kê · `#/me/them-bai` · `#/me/bai/:lessonId` · `#/me/cach-tinh-diem` · `#/me/sao-luu` · `#/me/khoa-azure` · `#/huong-dan`.

---

### Task 1: Kiểm tra Azure chạy được từ trình duyệt (cổng chặn)

Không viết mã sản phẩm trước khi xong task này. Kết quả quyết định cách cài `azure/azureSpeech.ts`.

**Files:**
- Create: `spike/azure-check.html`, `spike/azure-check.ts` (vứt đi sau, không đưa vào `src/`)
- Create: `docs/superpowers/specs/azure-spike-results.md`

**Interfaces:**
- Produces: file kết quả ghi rõ: đường tách lời được chọn (`'fast'` hoặc `'sdk'`), phiên bản API, vùng (region) dùng được, định dạng JSON thật trả về (dán một mẫu đã xoá bớt), cách kiểm tra khoá chạy được từ trình duyệt, gói F0 (miễn phí) có dùng được không.

- [ ] **Step 1: Lấy quyền truy cập Azure để thử.** Mạng của container chặn máy chủ Azure và cần một khoá thật. Dùng `request_credential` cho host `<region>.api.cognitive.microsoft.com` với `header_name: "Ocp-Apim-Subscription-Key"` (và host `<region>.stt.speech.microsoft.com` cho kết nối của SDK). Không bao giờ xin người dùng dán khoá vào chat. Nếu người dùng không có khoá để thử, dừng và báo lại (không tự bịa kết quả).
- [ ] **Step 2: Tạo âm thanh mẫu** bằng ffmpeg trong `tests/fixtures/` (xem Task 2 về script); cần một đoạn hội thoại hai giọng thật, ví dụ ghép hai file TTS hoặc một đoạn ghi âm hội thoại công khai có giấy phép phù hợp, dạng WAV 16 kHz mono.
- [ ] **Step 3: Thử "fast transcription" bằng `fetch` từ trang chạy ở `http://localhost:5173`**: `POST https://<region>.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=<mới nhất>` dạng multipart (`audio` + `definition` = `{"locales":["en-US"],"diarization":{"enabled":true,"maxSpeakers":2}}`). Ghi: CORS có qua không; mỗi `phrase` có `speaker`, `offsetMilliseconds`, `durationMilliseconds`, `text`, `words[]` (kèm thời gian) không.
- [ ] **Step 4: Nếu Step 3 bị CORS chặn**, thử `ConversationTranscriber` của Speech SDK với push stream nạp WAV, `requestWordLevelTimestamps()`, đầu ra dạng chi tiết; ghi có `speakerId` và thời gian từng từ không.
- [ ] **Step 5: Thử chấm phát âm bằng Speech SDK**: `PronunciationAssessmentConfig(reference, HundredMark, Phoneme, enableMiscue=true)`, `enableProsodyAssessment=true` cho `en-US`; thử thêm `en-GB`. Ghi tên các trường điểm (accuracy, fluency, completeness, prosody, pronunciation) và cấu trúc từng từ (`Word`, `AccuracyScore`, `ErrorType`), và `en-GB` có trả điểm ngữ điệu không.
- [ ] **Step 6: Thử một cách kiểm tra khoá từ trình duyệt** (ví dụ `POST https://<region>.api.cognitive.microsoft.com/sts/v1.0/issueToken`): CORS có qua, khoá sai trả mã gì, hết hạn mức trả mã gì.
- [ ] **Step 7: Ghi kết quả** vào `azure-spike-results.md`. **Cổng:** nếu cả Step 3 lẫn Step 4 đều không lấy được câu có người nói và thời gian từng từ, DỪNG và báo người dùng (bằng tiếng Việt) trước khi làm tiếp.
- [ ] **Step 8: Commit** file kết quả (không commit thư mục `spike/`).

---

### Task 2: Khung dự án và lớp dữ liệu

**Files:**
- Create: `package.json`, `vite.config.ts` (`base: './'`), `tsconfig.json`, `index.html`, `vitest.config.ts` (jsdom, setup nạp `fake-indexeddb/auto`), `src/main.tsx`, `src/version.ts`, `.gitignore`
- Create: `src/db/schema.ts`, `src/db/db.ts`
- Create: `tests/fixtures/make-fixtures.sh` (sinh `dialog.mp4` 20 giây có hình + tiếng, `tone.wav` cho micro giả, `silence.wav`)
- Test: `tests/unit/db.test.ts`

**Interfaces:**
- Produces (`src/db/schema.ts`):
```ts
export type Locale = 'en-US' | 'en-GB';
export type SpeakerId = string;                     // 'A', 'B' (cho phép 'C'… nếu có)
export type Component = 'accuracy' | 'completeness' | 'fluency' | 'prosody';
export interface WordTiming { text: string; startSec: number; endSec: number }   // thời gian tuyệt đối trong video
export interface Sentence { id: string; lessonId: string; order: number; speaker: SpeakerId;
  startSec: number; endSec: number; text: string; words: WordTiming[] | null } // null = chữ đã sửa, thời gian từng từ không tin được
export interface SubtitleCover { enabled: boolean; x: number; y: number; w: number; h: number } // tỷ lệ 0..1 của khung hình
export interface Lesson { id: string; title: string; status: 'draft' | 'ready'; createdAt: number; updatedAt: number;
  videoId: string | null; videoFileName: string; rangeStartSec: number; rangeEndSec: number;
  coverImage: Blob | null; speakerNames: Record<SpeakerId, string>; locale: Locale; subtitleCover: SubtitleCover }
export interface StoredVideo { id: string; blob: Blob; fileName: string; mimeType: string }
export interface ScoreComponents { accuracy: number; completeness: number; fluency: number; prosody: number | null }
export interface WordScore { word: string; accuracy: number; errorType: string }  // errorType như Azure trả: 'None' | 'Mispronunciation' | 'Omission' | 'Insertion' | …
export type Mode = 'practice' | 'roleplay';
export interface Attempt { id: string; lessonId: string; sentenceId: string; sentenceText: string; locale: Locale;
  mode: Mode; createdAt: number; durationSec: number; recordingId: string | null;
  status: 'scored' | 'pending'; components: ScoreComponents | null; words: WordScore[]; raw: unknown }
export interface ScoreFormula { enabled: Record<Component, boolean>; weights: Record<Component, number>; passThreshold: number }
export interface AppSettings { azureKey: string; azureRegion: string; formula: ScoreFormula;
  lastBackupAt: number | null; lastDataChangeAt: number | null; setupDone: boolean }
```
- Produces (`src/db/db.ts`), `DB_NAME = 'luyen-noi'`, `DB_VERSION = 1`, kho: `lessons`, `videos`, `sentences` (chỉ mục `lessonId`), `attempts` (chỉ mục `lessonId`, `createdAt`, `status`), `recordings`, `pendingAudio`, `settings`:
```ts
openAppDb(): Promise<IDBPDatabase>
saveLesson(l: Lesson): Promise<void>; getLesson(id: string): Promise<Lesson | undefined>; listLessons(): Promise<Lesson[]>
deleteLesson(id: string): Promise<void>            // xoá kèm video, câu, lượt thử, bản ghi của bài
saveVideo(v: StoredVideo): Promise<void>; getVideo(id: string): Promise<StoredVideo | undefined>
replaceSentences(lessonId: string, s: Sentence[]): Promise<void>; listSentences(lessonId: string): Promise<Sentence[]> // theo order
addAttempt(a: Attempt, recording: Blob | null, pendingWav: Blob | null): Promise<void>
updateAttempt(a: Attempt): Promise<void>; listAttempts(f?: { lessonId?: string; since?: number; status?: Attempt['status'] }): Promise<Attempt[]>
getRecording(id: string): Promise<Blob | undefined>; deleteRecordings(ids: string[]): Promise<void>
deleteRecordingsOlderThan(ms: number, now?: number): Promise<number>   // trả số bản đã xoá; điểm giữ nguyên, attempt.recordingId = null
getPendingWav(attemptId: string): Promise<Blob | undefined>; deletePendingWav(attemptId: string): Promise<void>
getSettings(): Promise<AppSettings>; saveSettings(patch: Partial<AppSettings>): Promise<AppSettings>
DEFAULT_SETTINGS: AppSettings   // formula = PRESETS.beginner của Task 5 (định nghĩa giá trị ở đây, Task 5 dùng lại)
```
Mọi hàm ghi dữ liệu học (bài, câu, lượt thử) cập nhật `lastDataChangeAt`.

- [ ] **Step 1:** `git init`, khởi tạo Vite React-TS, cài các gói ở Tech Stack; commit spec + plan hiện có. Chạy `bash tests/fixtures/make-fixtures.sh` → có 3 file mẫu.
- [ ] **Step 2: Viết test hỏng** `tests/unit/db.test.ts`:
  - `saveLesson`/`getLesson` khứ hồi đúng; `listSentences` trả theo `order`.
  - `deleteLesson('L1')` xoá video, câu, lượt thử, bản ghi của L1 nhưng giữ của L2.
  - `deleteRecordingsOlderThan(7*864e5, now)` xoá bản ghi cũ, trả đúng số lượng, các attempt liên quan có `recordingId === null`, `components` giữ nguyên.
  - `getSettings()` lần đầu trả `DEFAULT_SETTINGS` (`formula.passThreshold === 70`, `setupDone === false`).
  - `addAttempt` cập nhật `lastDataChangeAt`.
- [ ] **Step 3:** `npx vitest run tests/unit/db.test.ts` → FAIL (chưa có module).
- [ ] **Step 4:** Cài `src/db/schema.ts`, `src/db/db.ts` theo Interfaces.
- [ ] **Step 5:** `npx vitest run tests/unit/db.test.ts` → PASS; `npx tsc --noEmit` không lỗi.
- [ ] **Step 6: Commit** `feat: khung dự án và lớp dữ liệu IndexedDB`.

---

### Task 3: Xử lý âm thanh (WAV, cắt đoạn, nhận biết có tiếng nói)

**Files:**
- Create: `src/audio/wav.ts`, `src/audio/decode.ts`, `src/audio/voice.ts`
- Test: `tests/unit/wav.test.ts`, `tests/unit/voice.test.ts`, `tests/e2e/decode.spec.ts`

**Interfaces:**
- Produces:
```ts
encodeWav(samples: Float32Array, sampleRate: number): Blob             // PCM16 mono, header RIFF chuẩn
resampleTo16kMono(buf: AudioBuffer): Promise<Float32Array>            // OfflineAudioContext
decodeSegment(file: Blob, startSec: number, endSec: number): Promise<{ samples: Float32Array; sampleRate: 16000 }>
export const VOICE_THRESHOLD = 0.02;          // rms của một khung ~20 ms
export const MIN_VOICED_FRAMES = 5;           // ≥ 5 khung (~100 ms) vượt ngưỡng mới tính là có nói
export const MAX_RECORD_MS = 30_000;          // giới hạn an toàn mỗi lần nói
hasSpeech(frameRms: number[], threshold?: number, minFrames?: number): boolean
```

- [ ] **Step 1: Test hỏng** `wav.test.ts`: `encodeWav(new Float32Array([0, 1, -1]), 16000)` có kích thước 44 + 6 byte, 4 byte đầu là `RIFF`, sample rate đọc ở offset 24 là 16000, mẫu 1 → 32767, mẫu -1 → -32768.
- [ ] **Step 2: Test hỏng** `voice.test.ts`: toàn 0.0 → `false`; 4 khung 0.1 → `false`; 5 khung 0.1 rải rác → `true`; 100 khung 0.01 (tiếng ồn nhỏ) → `false`.
- [ ] **Step 3:** chạy hai test → FAIL.
- [ ] **Step 4:** cài `wav.ts`, `voice.ts`.
- [ ] **Step 5:** chạy lại → PASS.
- [ ] **Step 6: Test hỏng** `tests/e2e/decode.spec.ts` (Playwright, trang thử nội bộ nạp `dialog.mp4`): `decodeSegment(file, 5, 8)` trả `samples.length` trong khoảng 3 × 16000 ± 1%, `sampleRate === 16000`. Cài `decode.ts` (đọc `arrayBuffer`, `decodeAudioData`, cắt theo mẫu, resample). Chạy `npx playwright test tests/e2e/decode.spec.ts --trace off` → PASS.
- [ ] **Step 7: Commit** `feat: xử lý âm thanh`.

---

### Task 4: Dịch vụ giọng nói và chia câu

**Files:**
- Create: `src/azure/speechService.ts`, `src/azure/azureSpeech.ts`, `src/azure/mockSpeech.ts`, `src/lesson/segment.ts`
- Test: `tests/unit/segment.test.ts`, `tests/unit/azureSpeech.test.ts`, `tests/fixtures/transcribe-sample.json` (lấy từ mẫu thật ở Task 1), `tests/fixtures/assess-sample.json`

**Interfaces:**
- Consumes: kết quả Task 1; `encodeWav` (Task 3); kiểu ở `schema.ts`.
- Produces:
```ts
export interface RawWord { text: string; startMs: number; endMs: number }
export interface RawPhrase { speaker: number | null; startMs: number; endMs: number; text: string; words: RawWord[] }
export interface AssessmentResult { components: ScoreComponents; words: WordScore[]; raw: unknown }
export type SpeechErrorKind = 'bad-key' | 'quota' | 'network' | 'no-speech' | 'unknown';
export class SpeechError extends Error { kind: SpeechErrorKind }
export interface SpeechService {
  checkKey(key: string, region: string): Promise<void>                         // ném SpeechError('bad-key' | 'network' | …)
  transcribe(wav: Blob, locale: Locale): Promise<RawPhrase[]>                  // thời gian tương đối với đầu file wav
  assess(wav: Blob, referenceText: string, locale: Locale): Promise<AssessmentResult> // prosody chỉ xin khi en-US, ngược lại null
}
getSpeechService(): SpeechService      // trả window.__speechServiceOverride nếu có (test), ngược lại bản Azure đọc khoá từ settings
speechErrorMessage(e: SpeechError): string   // câu tiếng Việt cho người dùng
phrasesToSentences(lessonId: string, phrases: RawPhrase[], offsetSec: number): Sentence[]
```
- `phrasesToSentences`: tách mỗi phrase thành câu tại từ kết thúc bằng `.`, `?`, `!`; người nói đầu tiên gặp → `'A'`, người thứ hai → `'B'`, thứ ba → `'C'`; phrase không có `speaker` → lấy người nói khác với câu ngay trước (xen kẽ), câu đầu tiên → `'A'`; cộng `offsetSec` vào mọi thời gian; `order` liên tiếp từ 0; `id` = `crypto.randomUUID()`.
- `mockSpeech.ts` xuất `createMockSpeech(opts: { phrases?: RawPhrase[]; assess?: (ref: string) => AssessmentResult | SpeechError; checkKeyError?: SpeechErrorKind })`.

- [ ] **Step 1: Test hỏng** `segment.test.ts`:
  - một phrase speaker 1 "Hello. How are you?" → 2 câu cùng `'A'`, thời gian câu 2 bắt đầu ở từ "How".
  - speaker 1, 2, 1 → `'A'`, `'B'`, `'A'`; speaker 7 rồi 3 → `'A'`, `'B'` (theo thứ tự gặp).
  - speaker `null` ba lần → `'A'`, `'B'`, `'A'`.
  - `offsetSec = 30`: từ có `startMs 1000` → `startSec 31`.
  - fixture thật `transcribe-sample.json` → không câu rỗng, thời gian tăng dần.
- [ ] **Step 2: Test hỏng** `azureSpeech.test.ts`: hàm thuần `parseAssessment(rawJson, locale)` (xuất từ `azureSpeech.ts`) trên `assess-sample.json` trả đủ bốn điểm, `prosody === null` khi `locale === 'en-GB'`, từ bị bỏ sót có `errorType === 'Omission'`; hàm thuần `classifyHttpError(status, body)` → 401/403 khoá sai = `'bad-key'`, 429 hoặc thông báo hết hạn mức = `'quota'`.
- [ ] **Step 3:** chạy → FAIL.
- [ ] **Step 4:** cài `segment.ts`, `speechService.ts`, `azureSpeech.ts` (theo đường đã chọn ở Task 1), `mockSpeech.ts`.
- [ ] **Step 5:** chạy → PASS; `tsc` sạch.
- [ ] **Step 6: Commit** `feat: dịch vụ Azure và chia câu`.

---

### Task 5: Công thức điểm

**Files:**
- Create: `src/scoring/formula.ts`
- Test: `tests/unit/formula.test.ts`

**Interfaces:**
- Produces:
```ts
export const PRESETS: Record<'beginner' | 'advanced', ScoreFormula> = {
  beginner: { enabled: { accuracy: true, completeness: true, fluency: false, prosody: false },
              weights:  { accuracy: 70, completeness: 30, fluency: 0, prosody: 0 }, passThreshold: 70 },
  advanced: { enabled: { accuracy: true, completeness: true, fluency: true, prosody: true },
              weights:  { accuracy: 40, completeness: 20, fluency: 20, prosody: 20 }, passThreshold: 70 } }
computeScore(c: ScoreComponents, f: ScoreFormula): number   // 0..100 làm tròn số nguyên
isPassed(score: number, f: ScoreFormula): boolean           // score >= passThreshold
starsFor(score: number): 1 | 2 | 3 | 4 | 5                 // <40:1, <55:2, <70:3, <85:4, ≥85:5
wordColor(w: WordScore): 'green' | 'orange' | 'red'         // Omission/Mispronunciation hoặc <60 → red; <80 → orange; còn lại green
bestScore(attempts: Attempt[], f: ScoreFormula): number | null  // chỉ tính attempt 'scored'
```
- `computeScore`: trung bình có trọng số của thành phần đang bật **và** khác `null`; nếu tổng trọng số còn lại bằng 0 → trả `accuracy`.
- `DEFAULT_SETTINGS.formula` ở Task 2 phải bằng `PRESETS.beginner` (sửa Task 2 để import từ đây nếu cần, tránh lặp giá trị).

- [ ] **Step 1: Test hỏng**: `computeScore({accuracy: 80, completeness: 50, fluency: 10, prosody: 10}, PRESETS.beginner) === 71`; với `advanced` và `prosody: null` → trung bình có trọng số của 3 phần còn lại (40/20/20) = `(80*40+50*20+10*20)/80 === 55`; tắt hết → trả 80; `isPassed(70, f) === true`, `isPassed(69, f) === false`; ranh giới sao 39→1, 40→2, 69→3, 70→4, 85→5; `wordColor({errorType:'Omission', accuracy: 0})==='red'`, `{None, 75}`→`'orange'`, `{None, 90}`→`'green'`; `bestScore` bỏ qua attempt `pending`.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Commit** `feat: công thức tính độ chính xác`.

---

### Task 6: Thao tác sửa câu

**Files:**
- Create: `src/lesson/edit.ts`
- Test: `tests/unit/edit.test.ts`

**Interfaces:**
- Produces (hàm thuần, trả mảng mới, đánh lại `order`):
```ts
splitSentence(list: Sentence[], id: string, wordIndex: number): Sentence[]   // tách trước từ thứ wordIndex; cần words != null, nếu null thì tách theo tỷ lệ số chữ
mergeWithPrevious(list: Sentence[], id: string): Sentence[]                  // giữ speaker của câu trên, nối chữ và words (null nếu một bên null)
deleteSentence(list: Sentence[], id: string): Sentence[]
setSpeaker(list: Sentence[], id: string, speaker: SpeakerId): Sentence[]
setTimes(list: Sentence[], id: string, startSec: number, endSec: number): Sentence[]  // kẹp start < end, words giữ nguyên
setText(list: Sentence[], id: string, text: string): Sentence[]              // chữ khác bản cũ (bỏ qua khoảng trắng/hoa thường) → words = null
```

- [ ] **Step 1: Test hỏng**: tách "I have a dog and a cat." tại từ 4 → hai câu, câu 2 bắt đầu ở `words[4].startSec`, `order` 0,1,2…; gộp giữ speaker câu trên; `setText` đổi chữ → `words === null`, chỉ đổi hoa thường → giữ `words`; `setTimes` với end < start bị kẹp.
- [ ] **Step 2:** FAIL → **Step 3:** cài → **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat: thao tác sửa câu`.

---

### Task 7: Khung ứng dụng và thiết lập lần đầu

**Files:**
- Create: `src/App.tsx`, `src/ui/setup/BrowserGate.tsx`, `src/ui/setup/SetupPage.tsx`, `src/ui/parent/ParentLayout.tsx`, `src/ui/parent/KeySettingsPage.tsx`, `src/ui/common/Banner.tsx`
- Test: `tests/unit/setup.test.tsx`, `tests/e2e/setup.spec.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes: `getSettings/saveSettings`, `getSpeechService().checkKey`, `speechErrorMessage`.
- Produces: `App` với HashRouter và các tuyến ở phần "Cấu trúc file"; `isSupportedBrowser(ua: string, brands?: {brand: string}[]): boolean` (Chrome/Edge, không phải điện thoại) trong `BrowserGate.tsx`; `ParentLayout` (thanh điều hướng phía phụ huynh: Thống kê, Thêm bài, Cách tính điểm, Sao lưu, Khoá Azure, Hướng dẫn, "← Về chỗ học của bé") hiện `Banner` khi có lượt thử chờ chấm hoặc đến hạn sao lưu.
- Luồng thiết lập: chào → nhập khoá + chọn vùng (danh sách vùng đã thử ở Task 1, mặc định vùng được khuyên) → "Kiểm tra khoá" → cho phép micro, nói thử, nghe lại → gọi `navigator.storage.persist()` → `setupDone = true`. Chưa `setupDone` thì mọi tuyến (trừ `#/huong-dan`) chuyển về `#/thiet-lap`. Nút "Vào chỗ phụ huynh" ở góc thư viện bé dẫn tới `#/me`.

- [ ] **Step 1: Test hỏng** `setup.test.tsx` (mock speech): khoá sai → hiện đúng câu của `speechErrorMessage({kind:'bad-key'})`, không lưu; khoá đúng → lưu `azureKey`, `azureRegion`; `isSupportedBrowser` đúng với UA Chrome/Edge Windows, sai với Firefox, Safari, Chrome Android.
- [ ] **Step 2:** FAIL → **Step 3:** cài → **Step 4:** PASS.
- [ ] **Step 5: Test e2e** `setup.spec.ts` (Chromium, `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --use-file-for-fake-audio-capture=tests/fixtures/tone.wav`, mock speech qua `addInitScript`): đi hết luồng thiết lập, tải lại trang vẫn ở thư viện (không quay về thiết lập). Chạy `npx playwright test tests/e2e/setup.spec.ts --trace off` → PASS.
- [ ] **Step 6: Commit** `feat: khung ứng dụng và thiết lập lần đầu`.

---

### Task 8: Thêm video

**Files:**
- Create: `src/ui/parent/AddVideoPage.tsx`, `src/lesson/importVideo.ts`
- Test: `tests/unit/importVideo.test.ts`, `tests/e2e/add-video.spec.ts`

**Interfaces:**
- Consumes: `decodeSegment`, `encodeWav`, `getSpeechService().transcribe`, `phrasesToSentences`, `saveVideo/saveLesson/replaceSentences`.
- Produces:
```ts
export const MAX_FILE_BYTES = 1_000_000_000;   // 1 GB
export const MAX_RANGE_SEC = 15 * 60;          // 15 phút
export type ImportStage = 'saving' | 'extracting' | 'transcribing' | 'done';
validateImport(file: { size: number; type: string }, startSec: number, endSec: number, durationSec: number): string | null // câu lỗi tiếng Việt hoặc null
importVideo(file: File, startSec: number, endSec: number, onStage: (s: ImportStage) => void, signal: AbortSignal): Promise<string> // trả lessonId (status 'draft')
```
- Màn hình: chọn/kéo thả file → xem trước video (`<video>` từ object URL) → đặt "Từ" / "Đến" bằng nút "Đặt tại đây" hoặc ô `phút:giây` → "Bắt đầu tách lời" → thanh tiến trình theo `ImportStage` bằng tiếng Việt, nút "Huỷ" → xong chuyển tới `#/me/bai/:lessonId`. Trong lúc tách: `beforeunload` hỏi xác nhận. Ảnh bìa: chụp khung hình ở `startSec + 1` qua canvas. Tên bài mặc định: tên file bỏ phần mở rộng. Lưu cả file gốc (không cắt video), phát theo `rangeStartSec/rangeEndSec`.
- Lỗi (huỷ, lỗi Azure, `QuotaExceededError`): xoá bài nháp và video đã lưu, hiện thông báo; `QuotaExceededError` → "Trình duyệt hết chỗ lưu. Hãy xoá bớt bài cũ hoặc bản ghi cũ trong mục Sao lưu".

- [ ] **Step 1: Test hỏng** `importVideo.test.ts`: `validateImport` báo lỗi khi file > 1 GB, khi `type` không bắt đầu bằng `video/`, khi `endSec - startSec > 900`, khi `endSec <= startSec`, khi `endSec > durationSec`; trả `null` khi hợp lệ. `importVideo` với mock speech trả 0 câu → ném lỗi có câu "Không nghe ra lời tiếng Anh nào trong đoạn này" và không còn bài/video nào trong DB; với `saveVideo` ném `QuotaExceededError` → câu hết chỗ lưu ở trên, DB sạch; `signal.abort()` giữa chừng → DB sạch.
- [ ] **Step 2:** FAIL → **Step 3:** cài → **Step 4:** PASS.
- [ ] **Step 5: Test e2e** `add-video.spec.ts`: nạp `dialog.mp4`, đặt đoạn 0:02–0:12, mock speech trả 3 phrase → tới trang sửa bài với 3 câu; bài chưa xuất hiện ở `#/`. Chạy → PASS.
- [ ] **Step 6: Commit** `feat: thêm video và tự tách lời`.

---

### Task 9: Trang cài đặt bài và ô che phụ đề

**Files:**
- Create: `src/ui/parent/LessonEditorPage.tsx`, `src/ui/common/SegmentPlayer.tsx`, `src/ui/common/SubtitleCoverBox.tsx`
- Test: `tests/unit/lessonEditor.test.tsx`, `tests/unit/subtitleCover.test.ts`, `tests/e2e/editor.spec.ts`

**Interfaces:**
- Consumes: các hàm của `lesson/edit.ts`, `getLesson/saveLesson/listSentences/replaceSentences/getVideo`.
- Produces:
```ts
// SegmentPlayer.tsx
export interface SegmentPlayerHandle { playSegment(startSec: number, endSec: number, rate?: 1 | 0.75): Promise<void>; stop(): void; currentTime(): number }
export const SegmentPlayer: React.ForwardRefExoticComponent<{ src: string; cover: SubtitleCover; editableCover?: boolean;
  onCoverChange?: (c: SubtitleCover) => void } & React.RefAttributes<SegmentPlayerHandle>>
// SubtitleCoverBox.tsx (hàm thuần cho kéo/đổi cỡ)
moveCover(c: SubtitleCover, dx: number, dy: number): SubtitleCover       // dx, dy là tỷ lệ; kẹp trong [0,1]
resizeCover(c: SubtitleCover, dw: number, dh: number): SubtitleCover     // w, h tối thiểu 0.05; kẹp trong khung
DEFAULT_COVER: SubtitleCover = { enabled: false, x: 0, y: 0.8, w: 1, h: 0.18 }
```
- `playSegment` dừng đúng `endSec` (theo `requestVideoFrameCallback`, sai lệch ≤ 0,1 s), `preservesPitch = true`, resolve khi dừng.
- Trang: tên bài, đổi ảnh bìa (chụp khung đang dừng), tên vai cho mỗi người nói, chọn giọng chấm (Mỹ/Anh), công tắc che phụ đề + ô kéo trên video; bảng câu theo phác thảo trong spec (nghe thử, sửa chữ, nút đổi người nói, nhích ±0,1 s và "đặt tại vị trí đang phát" cho đầu/cuối, tách tại từ được chọn, gộp với câu trên, xoá); nút "Lưu bài" → `status = 'ready'`, quay về `#/me`. Bài đã sẵn sàng thì lưu thay đổi là ghi đè câu; lượt thử cũ không bị đụng. Thiếu video (sau khôi phục bản Gọn) → nút "Chọn lại file video" (lưu video mới, giữ câu).

- [ ] **Step 1: Test hỏng** `subtitleCover.test.ts`: `moveCover` không ra khỏi khung; `resizeCover` không nhỏ hơn 0.05 và không vượt mép.
- [ ] **Step 2: Test hỏng** `lessonEditor.test.tsx`: đổi người nói câu 2 rồi "Lưu bài" → DB có `speaker` mới và `status === 'ready'`; sửa chữ câu → `words === null` sau khi lưu; một attempt có sẵn của câu đã xoá vẫn còn nguyên trong DB.
- [ ] **Step 3:** FAIL → **Step 4:** cài → **Step 5:** PASS.
- [ ] **Step 6: Test e2e** `editor.spec.ts`: bật che phụ đề, kéo ô lên trên, lưu, mở lại → ô ở đúng chỗ (so tỷ lệ ± 0.01); bấm nghe thử câu 1 → video dừng trong khoảng `endSec ± 0.15`. Chạy → PASS.
- [ ] **Step 7: Commit** `feat: trang cài đặt bài và ô che phụ đề`.

---

### Task 10: Ghi âm và Phần 1 (luyện từng câu)

**Files:**
- Create: `src/audio/recorder.ts`, `src/lesson/practiceSession.ts`, `src/ui/kid/PracticePage.tsx`, `src/ui/common/WordResult.tsx`, `src/ui/common/Stars.tsx`, `src/ui/common/MicIndicator.tsx`, `src/lesson/pendingRetry.ts`
- Test: `tests/unit/practiceSession.test.ts`, `tests/unit/pendingRetry.test.ts`, `tests/e2e/practice.spec.ts`

**Interfaces:**
- Consumes: `hasSpeech`, `MAX_RECORD_MS`, `encodeWav`, `getSpeechService().assess`, `addAttempt/updateAttempt/listAttempts`, công thức điểm, `SegmentPlayer`.
- Produces:
```ts
// recorder.ts
export type RecordOutcome = { kind: 'ok'; wav: Blob; opus: Blob; durationSec: number } | { kind: 'no-speech' } | { kind: 'mic-error'; message: string }
recordUtterance(opts: { signal: AbortSignal; onLevel?: (rms: number) => void }): Promise<RecordOutcome>
// bắt đầu ghi ngay; dừng khi signal.abort() (nút "Xong") hoặc tới MAX_RECORD_MS; không tự dừng khi im lặng;
// dừng xong mà !hasSpeech(...) → { kind: 'no-speech' }
// practiceSession.ts (logic, không phụ thuộc UI)
scoreAndSave(p: { lesson: Lesson; sentence: Sentence; mode: Mode; rec: Extract<RecordOutcome, {kind:'ok'}> }): Promise<Attempt> // lỗi Azure 'quota'|'network' → lưu 'pending' + pendingWav; 'bad-key' cũng 'pending'
sentenceStatus(attempts: Attempt[], f: ScoreFormula): 'passed' | 'tried' | 'untried'
reviewQueue(sentences: Sentence[], attempts: Attempt[], f: ScoreFormula): string[]   // id câu 'tried' hoặc 'untried', theo order
// pendingRetry.ts
retryPending(): Promise<{ scored: number; stillPending: number }>   // gọi khi mở app và khi sự kiện 'online'; xong thì xoá pendingWav
```
- Màn hình (theo spec 7.5): video phát đoạn câu (che phụ đề nếu bật) → hiện chữ câu → micro tự bật "Đến lượt con nói!" + `MicIndicator` + nút to "Xong" (không tự dừng khi im lặng) → bấm "Xong" → "Đang chấm…" → `WordResult` (từ tô xanh/cam/đỏ, bấm từ đỏ/cam phát `word.startSec-0.1 … endSec+0.1` nếu `sentence.words` có và khớp theo chữ, ngược lại không cho bấm) + `Stars` + ✔ khi đạt. Nút: Nghe lại, Nghe chậm (0,75×), Nói lại, ← Câu trước, Tiếp →. Thanh tiến trình trên cùng: mỗi câu một ô xanh/cam/xám, bấm để nhảy. Hết bài: màn chúc mừng + "Ôn lại câu chưa đạt" (đi theo `reviewQueue`). Không hiện %.
- Thông báo cho bé: `no-speech` → "Con chưa nói gì, thử lại nhé!"; `pending` → "Chưa chấm được, sẽ chấm sau" (vẫn cho Tiếp); `mic-error` → "Micro chưa bật. Nhờ mẹ giúp nhé!" kèm hướng dẫn ngắn cho người lớn.

- [ ] **Step 1: Test hỏng** `practiceSession.test.ts` (mock speech + fake-indexeddb):
  - assess thành công → attempt `scored`, có `recordingId`, `sentenceText` = chữ câu lúc đó.
  - assess ném `SpeechError('quota')` → attempt `pending`, có `pendingWav`, `components === null`.
  - `sentenceStatus`: không attempt → `'untried'`; điểm tốt nhất 65 → `'tried'`; một lần 65 một lần 72 → `'passed'`.
  - `reviewQueue` bỏ câu `'passed'`, giữ thứ tự.
- [ ] **Step 2: Test hỏng** `pendingRetry.test.ts`: 2 attempt pending, mock lần này thành công → `{scored: 2, stillPending: 0}`, pendingWav đã xoá; mock vẫn lỗi `'network'` → `{scored: 0, stillPending: 2}`.
- [ ] **Step 3:** FAIL → **Step 4:** cài → **Step 5:** PASS.
- [ ] **Step 6: Test e2e** `practice.spec.ts` (micro giả `tone.wav`, mock speech):
  - bài 3 câu: câu 1 mock 90 điểm → hiện 5 sao và ✔; bấm Tiếp; câu 2 mock 50 → ô thứ 2 màu cam; bấm Tiếp vẫn đi được; tới cuối → "Ôn lại câu chưa đạt" chỉ đi qua câu 2 và 3.
  - micro giả `silence.wav`, bấm "Xong" → hiện "Con chưa nói gì, thử lại nhé!", DB không có attempt mới.
  - mock `quota` → hiện "Chưa chấm được, sẽ chấm sau", Tiếp vẫn bấm được, `#/me` có dải thông báo chờ chấm.
  - micro bị từ chối (không cấp quyền) → câu "Micro chưa bật…".
  - Không có ký tự `%` nào trong nội dung trang bé.
- [ ] **Step 7:** `npx playwright test tests/e2e/practice.spec.ts --trace off` → PASS.
- [ ] **Step 8: Commit** `feat: ghi âm và luyện từng câu`.

---

### Task 11: Thư viện bài của bé và Phần 2 (nhập vai)

**Files:**
- Create: `src/ui/kid/LibraryPage.tsx`, `src/ui/kid/RolePlayPage.tsx`, `src/lesson/rolePlay.ts`
- Test: `tests/unit/rolePlay.test.ts`, `tests/unit/library.test.tsx`, `tests/e2e/roleplay.spec.ts`

**Interfaces:**
- Consumes: `recordUtterance`, `scoreAndSave` (với `mode: 'roleplay'`), `SegmentPlayer`, `WordResult`, `Stars`, `listLessons/getVideo/listSentences/listAttempts`.
- Produces:
```ts
export type RolePlayStep = { kind: 'play'; sentenceIds: string[] } | { kind: 'speak'; sentenceId: string };
buildRolePlaySteps(sentences: Sentence[], kidSpeaker: SpeakerId): RolePlayStep[] // gộp các câu liền nhau của vai khác vào một bước 'play'; mỗi câu của bé là một bước 'speak'
visibleLessons(lessons: Lesson[], videoIds: Set<string>): Lesson[]               // status 'ready' và videoId có trong kho; mới nhất trước
lessonProgressForKid(sentences: Sentence[], attempts: Attempt[], f: ScoreFormula): number // tỷ lệ câu 'passed', 0..1 (chỉ dùng vẽ thanh, không hiện số)
```
- Thư viện: lưới thẻ (ảnh bìa, tên, thanh tiến độ); bấm thẻ → chọn "Luyện từng câu" hoặc "Nhập vai" → chọn vai (hiện tên vai, mặc định `'B'`). Góc màn hình: nút nhỏ "Chỗ của mẹ".
- Nhập vai (spec 7.6): bước `play` → phát lần lượt các câu → bước `speak` → hiện chữ câu của bé, micro tự bật → chấm, hiện sao + từ màu, nút "Nghe mẫu", "Nói lại", "Tiếp tục ▶" → bước sau. Hết: màn chúc mừng.

- [ ] **Step 1: Test hỏng** `rolePlay.test.ts`: chuỗi A,A,B,A,B,B với bé là B → `[play[A1,A2], speak B3, play[A4], speak B5, speak B6]`; bé là A với chuỗi bắt đầu bằng A → bước đầu là `speak`; `visibleLessons` loại bài `draft` và bài thiếu video.
- [ ] **Step 2: Test hỏng** `library.test.tsx`: chỉ hiện bài sẵn sàng có video; chọn "Nhập vai" mặc định chọn vai B và hiện tên vai đã đặt.
- [ ] **Step 3:** FAIL → **Step 4:** cài → **Step 5:** PASS.
- [ ] **Step 6: Test e2e** `roleplay.spec.ts`: bài A,B,A,B; bé chọn B → video phát câu A1 rồi dừng, hiện chữ B2, nói (micro giả), có sao, bấm "Tiếp tục ▶" → phát A3; DB có attempt `mode === 'roleplay'`. Chạy → PASS.
- [ ] **Step 7: Commit** `feat: thư viện bài và nhập vai`.

---

### Task 12: Bảng thống kê và màn hình cách tính điểm

**Trước khi vẽ biểu đồ, nạp skill `dataviz` và làm theo.**

**Files:**
- Create: `src/scoring/stats.ts`, `src/ui/parent/DashboardPage.tsx`, `src/ui/parent/ScoringSettingsPage.tsx`
- Test: `tests/unit/stats.test.ts`, `tests/unit/scoringSettings.test.tsx`

**Interfaces:**
- Consumes: `computeScore`, `isPassed`, `wordColor`, `bestScore`, `PRESETS`, `listAttempts/listLessons/listSentences/getRecording/deleteRecordings/deleteRecordingsOlderThan/saveSettings`.
- Produces:
```ts
export type RangeKey = 'week' | 'month' | 'all';
rangeBounds(key: RangeKey, now: number): { start: number; prevStart: number | null }   // tuần bắt đầu thứ Hai 00:00 giờ máy
export interface Summary { avg: number | null; prevAvg: number | null; sessions: number; practiceSec: number; passedSentences: number }
summarize(attempts: Attempt[], f: ScoreFormula, key: RangeKey, now: number): Summary
// buổi luyện = các attempt cách nhau ≤ 30 phút; practiceSec = Σ(cuối − đầu + durationSec của attempt cuối) mỗi buổi
dailySeries(attempts: Attempt[], f: ScoreFormula, key: RangeKey, now: number): { day: string; practice: number | null; roleplay: number | null }[]
componentSeries(attempts: Attempt[], key: RangeKey, now: number): { day: string; accuracy: number | null; completeness: number | null; fluency: number | null; prosody: number | null }[]
troubleWords(attempts: Attempt[], minTotal?: number): { word: string; wrong: number; total: number }[]  // wrong = wordColor 'red'; chuẩn hoá chữ thường, bỏ dấu câu; minTotal mặc định 2; sắp theo wrong giảm dần
lessonTable(lessons: Lesson[], sentencesByLesson: Map<string, Sentence[]>, attempts: Attempt[], f: ScoreFormula): { lessonId: string; title: string; passed: number; total: number; avg: number | null; lastAt: number | null }[]
```
Mọi điểm tính từ `components` + công thức hiện tại (không lưu điểm tổng), nên đổi công thức là mọi con số tự tính lại.
- Thống kê (spec 7.7): chọn khoảng; thẻ số (độ chính xác TB và chênh lệch với kỳ trước, số buổi, thời gian, số câu đạt); biểu đồ theo ngày tách Phần 1/Phần 2; biểu đồ nhỏ từng thành phần; bảng từ hay sai (bấm nghe giọng gốc qua `SegmentPlayer` nếu tìm được thời gian từ, và giọng bé ở lần sai gần nhất); bảng từng bài → bấm vào xem từng câu: điểm tốt nhất, số lần thử, nghe từng bản ghi, xoá bản ghi; nút "Xoá bản ghi cũ hơn [30] ngày"; dòng "Đã dùng X MB" (`navigator.storage.estimate()`); cho bài: nút sửa (→ editor) và xoá bài (hỏi xác nhận, nói rõ xoá cả kết quả).
- Cách tính điểm (spec 7.8): bốn công tắc + thanh kéo 0–100, chọn mức có sẵn, ô mốc đạt, câu ví dụ "Với cách tính này, câu gần nhất của bé được N%", ghi chú ngữ điệu chỉ có với giọng Mỹ, nút "Về mặc định", "Lưu".

- [ ] **Step 1: Test hỏng** `stats.test.ts` (giờ cố định `now`):
  - `rangeBounds('week', <thứ Tư>)` bắt đầu thứ Hai 00:00.
  - 3 attempt cách nhau 5 phút + 1 attempt sau 2 giờ → `sessions === 2`.
  - đổi công thức từ `beginner` sang `advanced` làm `avg` thay đổi đúng như `computeScore`.
  - attempt `pending` không vào `avg`.
  - `troubleWords`: "Favorite," và "favorite" gộp chung; từ chỉ nói 1 lần bị loại khi `minTotal = 2`.
  - `lessonTable`: attempt của câu đã xoá vẫn tính vào `avg` của bài nhưng không vào `passed/total`.
- [ ] **Step 2: Test hỏng** `scoringSettings.test.tsx`: tắt "Nói đủ từ", lưu → `settings.formula.enabled.completeness === false`; "Về mặc định" → bằng `PRESETS.beginner`; mốc đạt nhập 65 → lưu 65.
- [ ] **Step 3:** FAIL → **Step 4:** cài → **Step 5:** PASS.
- [ ] **Step 6: Kiểm tra bằng mắt**: chạy `npm run dev`, nạp dữ liệu mẫu (script nhỏ trong test e2e hoặc nút ẩn chỉ ở chế độ dev), chụp `#/me` bằng Playwright, xem ảnh: chữ không tràn, biểu đồ đọc được.
- [ ] **Step 7: Commit** `feat: bảng thống kê và cách tính điểm`.

---

### Task 13: Sao lưu, khôi phục, nhắc sao lưu

**Files:**
- Create: `src/db/backup.ts`, `src/ui/parent/BackupPage.tsx`
- Test: `tests/unit/backup.test.ts`

**Interfaces:**
- Consumes: mọi hàm đọc/ghi của `db.ts`.
- Produces:
```ts
export type BackupKind = 'full' | 'compact';
exportBackup(kind: BackupKind): Promise<{ blob: Blob; fileName: string }>   // zip: manifest.json {format: 1, kind, createdAt, appVersion, dbVersion} + data.json + files/…
// tên file: `luyen-noi-sao-luu-${kind === 'full' ? 'day-du' : 'gon'}-YYYY-MM-DD-HHmm.zip`
importBackup(file: Blob, mode: 'replace' | 'merge'): Promise<{ lessons: number; attempts: number; missingVideos: number }>
backupDue(s: AppSettings, now: number): boolean   // lastDataChangeAt > (lastBackupAt ?? 0) và now − (lastBackupAt ?? 0) > 7 ngày
```
- Không bao giờ ghi `azureKey`/`azureRegion` vào file. `compact`: không kèm video và bản ghi; khi khôi phục, `lesson.videoId = null` (bài bị ẩn với bé, editor hiện "Chọn lại file video"). `merge`: chỉ thêm bản ghi có `id` chưa có. File sai định dạng / `format` lạ → câu lỗi tiếng Việt, không đụng dữ liệu. Xuất xong cập nhật `lastBackupAt`. Trang Sao lưu giải thích ngắn vì sao cần sao lưu và cảnh báo không dùng "Xoá dữ liệu duyệt web" cho trang này. `ParentLayout` hiện nhắc khi `backupDue`.

- [ ] **Step 1: Test hỏng** `backup.test.ts`:
  - xuất `full` → xoá DB → nhập `replace` → bài, câu, attempt, video, bản ghi giống hệt; `azureKey` không có trong nội dung zip (tìm chuỗi khoá trong mọi file).
  - xuất `compact` → nhập vào DB trống → `missingVideos === số bài`, `visibleLessons` (Task 11) trả rỗng.
  - nhập `merge` cùng một file hai lần → số attempt không đổi sau lần thứ hai.
  - file không phải zip → ném lỗi có câu "File này không phải bản sao lưu của ứng dụng", DB không đổi.
  - `backupDue`: chưa sao lưu bao giờ + có dữ liệu + 8 ngày → `true`; vừa sao lưu → `false`; không có thay đổi mới → `false`.
- [ ] **Step 2:** FAIL → **Step 3:** cài → **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat: sao lưu và khôi phục`.

---

### Task 14: Hướng dẫn, đưa lên GitHub Pages, thử toàn bộ

**Files:**
- Create: `src/ui/guide/GuidePage.tsx` (nội dung tiếng Việt), `public/huong-dan/img/*.png` (ảnh chụp), `scripts/screenshots.ts`, `scripts/guide-pdf.ts`, `public/huong-dan/huong-dan.pdf`, `.github/workflows/deploy.yml`, `tests/e2e/smoke.spec.ts`, `README.md`
- Modify: `src/version.ts` (`APP_VERSION = '1.0.0'`)

**Interfaces:**
- Consumes: toàn bộ ứng dụng; kết quả Task 1 (vùng Azure khuyên dùng, gói F0 có dùng được không).

- Nội dung hướng dẫn theo đúng 8 mục ở spec 7.1b. Ảnh chụp màn hình của chính ứng dụng do `scripts/screenshots.ts` chụp (Playwright, `deviceScaleFactor: 2`, dữ liệu mẫu, mock speech). Phần Azure Portal: không chụp được, viết từng bước bằng chữ, dẫn link trang hướng dẫn chính thức của Microsoft, ghi rõ chọn vùng nào và gói nào (theo Task 1), cách đặt cảnh báo chi tiêu (Cost Management → Budgets). Giá cả ghi kèm ngày kiểm tra và link bảng giá.
- PDF: `scripts/guide-pdf.ts` mở `#/huong-dan` và `page.pdf({ format: 'A4' })`.
- `deploy.yml`: khi push lên `main` → `npm ci`, `npm test`, `npx playwright install --with-deps chromium`, `npx playwright test --trace off`, `npm run build`, đưa `dist/` lên GitHub Pages.

- [ ] **Step 1: Test e2e hỏng** `smoke.spec.ts` (trên bản `npm run build && npx vite preview`): thiết lập → thêm `dialog.mp4` → sửa một câu → lưu bài → bé luyện 1 câu → nhập vai 1 lượt → thống kê có 2 lượt thử → sao lưu gọn tải về được → `#/huong-dan` mở được và có 8 mục.
- [ ] **Step 2:** viết hướng dẫn, chụp ảnh, xuất PDF; chạy `npx playwright test --trace off` (toàn bộ) và `npx vitest run` → tất cả PASS.
- [ ] **Step 3: Tạo kho mã GitHub**: gọi `offer_new_repository` (tên gợi ý `luyen-noi-tieng-anh`), chờ người dùng tạo; thêm remote, push `main`; bật GitHub Pages (nguồn: GitHub Actions) bằng `gh api`; chờ workflow xanh; mở đường link Pages bằng Playwright → trang thiết lập hiện ra.
- [ ] **Step 4: Thử thật với Azure** (nếu Task 1 đã có quyền): chạy luồng smoke trên trang Pages với khoá thật và một video hội thoại thật → ghi kết quả (độ chính xác tách câu, điểm mẫu khi chính người thử nói) vào `docs/superpowers/specs/azure-spike-results.md`.
- [ ] **Step 5: Commit** `docs: hướng dẫn thiết lập và triển khai` và push.

---

## Ghi chú tự rà soát

- Mọi mục của spec đã có task: thiết lập (7), hướng dẫn (14), thêm video và đoạn X–Y (8), trang cài đặt bài + che phụ đề + giọng chấm (9), thư viện (11), Phần 1 (10), Phần 2 (11), thống kê (12), chấm điểm + cách tính điểm (5, 12), dung lượng hiển thị (12), sao lưu/khôi phục/nhắc (13), cập nhật dữ liệu theo phiên bản (2), chỉ Chrome/Edge (7), đóng tab khi đang tách (8), lưu lượt thử ngay (10), chấm lại khi có mạng (10).
- Quyết định của người làm (ghi lại để người dùng biết): lưu nguyên file video và phát theo đoạn (không cắt video trong trình duyệt); giới hạn file 1 GB và đoạn 15 phút; ghi âm tối đa 30 giây (an toàn), bé tự bấm "Xong"; ranh giới sao và màu từ như Task 5; xoá bài là xoá cả kết quả của bài (có hỏi xác nhận).

---

## Phần bổ sung (20/12/2026): nghe và chấm trên máy — Task 15–18

Theo spec mục 10. Task 1 (thử Azure thật) bị huỷ: người dùng không tạo được tài khoản.
Kết quả thử nhanh (spike, 20/12): `whisper-base.en_timestamped` q8 trong Chromium/WASM chép đúng hội thoại espeak 14 s
trong 5 s, có thời gian từng từ; chấm ép theo câu mẫu cho "dog" đúng 0,84, nói thành "duck" 0,007, bỏ "I have" 0,02/0,001.

### Task 15: Lõi tính toán (hàm thuần)
**Files:** `src/local/wordProbScore.ts`, `src/local/diarize.ts`, `src/local/wav.ts` (đọc WAV PCM16 → Float32Array);
test `tests/unit/wordProbScore.test.ts`, `tests/unit/diarize.test.ts`, `tests/unit/localWav.test.ts`.
- `scoreFromTokenProbs(reference: string, tokens: {text: string; prob: number}[], pauses: number): AssessmentResult`
  — gom token thành từ (token bắt đầu bằng dấu cách mở từ mới), bỏ token chỉ có dấu câu; điểm từ = trung bình log xác suất
  các token của từ, đổi ra `round(100·clamp(1 + log10(p)/2.5, 0, 1))`; `errorType` = 'Omission' nếu điểm < 25,
  'Mispronunciation' nếu < 60, còn lại 'None'; thành phần như spec 10; `prosody: null`; không có từ nào → SpeechError('no-speech').
- `countLongPauses(pcm: Float32Array, sampleRate: number): number` — khung 20 ms, ngưỡng `VOICE_THRESHOLD`, đếm khoảng lặng ≥ 0,6 s
  nằm giữa hai đoạn có tiếng.
- `assignSpeakers(segments: {startSec, endSec}[], pcm, sampleRate): number[]` — mỗi đoạn: cao độ trung vị (tự tương quan, 70–400 Hz)
  và độ sáng âm (zero-crossing rate); chuẩn hoá; 2-means; nhóm thấy trước là 1. Nếu khoảng cách giữa hai tâm < ngưỡng → xen kẽ 1,2,1,2.
- Test: giọng giả (sóng có hài 110 Hz vs 220 Hz) → hai nhóm đúng; cùng cao độ → xen kẽ; từ xác suất thấp → đỏ và giảm "Nói đủ từ".

### Task 16: Bộ nghe chạy trong Worker + SpeechService "trên máy"
**Files:** `src/local/whisperWorker.ts`, `src/local/localSpeech.ts`, `src/local/model.ts` (hằng số mô hình, đường dẫn WASM);
sửa `src/azure/speechService.ts` (thêm `prepare?(onProgress)`, kiểu lỗi 'model'), `src/main.tsx`, `src/db/schema.ts`
(`AppSettings.engine: 'local' | 'azure'`, mặc định 'local'), `vite.config.ts` nếu cần.
- Worker: nạp processor + model một lần (báo tiến độ tải); `transcribe(pcm)` = pipeline ASR `return_timestamps: 'word'`,
  `chunk_length_s: 30`; `score(pcm, text)` = một lượt ép theo câu mẫu (`<|startoftranscript|><|notimestamps|>` + token câu mẫu), trả xác suất từng token.
- `localSpeech.transcribe` → chia câu theo dấu câu, gán người nói bằng `assignSpeakers`, trả `RawPhrase[]` (mỗi câu một phrase).
- `localSpeech.assess` → `scoreFromTokenProbs` + `countLongPauses`.
- `getSpeechService()` chọn theo `settings.engine` (mock vẫn ưu tiên).
- Test e2e thật (chỉ chạy khi `E2E_REAL=1`, cần mạng tới huggingface.co): `tests/e2e/real-local.spec.ts` — thêm bài từ
  `tests/fixtures/speech/dialog-speech.mp4` → ra 5 câu đúng chữ, người nói A/B/A/B; chấm `kid-correct.wav` cao hơn `kid-wrong.wav` ở từ "dog".

### Task 17: Giao diện
- Thiết lập: bước "Tải bộ nghe giọng nói" thay bước khoá (tiến độ %, lỗi mạng tiếng Việt, nút thử lại).
- `KeySettingsPage` → "Azure (không bắt buộc)": công tắc chấm bằng Azure, form khoá như cũ.
- Cách tính điểm: khi chấm trên máy, "Ngữ điệu" bị khoá và ghi chú; "Trôi chảy" ghi "ước tính".
- Thêm bài: chữ chờ "Máy đang nghe video…", tiến độ tải mô hình nếu chưa có.
- Cập nhật mọi test có chữ cũ.

### Task 18: Hướng dẫn và kiểm tra cuối
- Hướng dẫn: mục 3 "Tải bộ nghe giọng nói"; Azure thành phụ lục; sự cố mới (tải mô hình lỗi, máy chậm). Chụp lại ảnh, xuất PDF.
- Toàn bộ test xanh, smoke trên bản build. Sau đó Task 14 Step 3 (kho GitHub, Pages) và rà soát độc lập.
