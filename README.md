# PhinQuest — Luyện nói tiếng Anh

Trang web giúp bé 6–7 tuổi luyện nói tiếng Anh theo video hội thoại của hai người bản xứ.
Phụ huynh thêm video, máy tự tách từng câu và đoán người nói; bé nghe rồi nói lại và được chấm phát âm;
cuối bài bé đóng vai một người trong video. Phụ huynh xem thống kê và tự chỉnh cách tính điểm.

- Nghe và chấm ngay trên máy bằng Whisper (`onnx-community/whisper-base.en_timestamped`, khoảng 80 MB,
  chạy qua `@huggingface/transformers` trong Web Worker). Mô hình tải từ huggingface.co lần đầu rồi nằm trong
  bộ nhớ đệm của trình duyệt. Điểm phát âm = xác suất mô hình gán cho từng từ của câu mẫu khi nghe tiếng bé.
- Azure Speech là bộ chấm tuỳ chọn (cần khoá), bật ở "Chỗ của mẹ → Azure (tuỳ chọn)".

- Chạy hoàn toàn trong trình duyệt (Chrome/Edge trên máy tính). Dữ liệu nằm trong IndexedDB của máy,
  sao lưu/khôi phục bằng file .zip. Không có máy chủ riêng.
- Hướng dẫn cho người dùng: mở trang rồi vào `#/huong-dan` (có bản PDF trong `public/huong-dan/`).
- Hướng dẫn tạo khoá Azure (không bắt buộc): `docs/huong-dan-tao-khoa-azure.md`.
- Thiết kế: `docs/superpowers/specs/2026-12-19-luyen-noi-tieng-anh-design.md`.
- Quyết định khi làm và lỗi nhỏ còn để lại: `docs/quyet-dinh-khi-lam.md`.

## Phát triển

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # test đơn vị (Vitest)
npx playwright test --trace off   # test đầu-cuối, bộ chấm giả và micro giả
E2E_REAL=1 E2E_PREVIEW=1 E2E_PORT=4180 npx playwright test real --trace off   # bộ nghe thật trên bản build (tải mô hình)
npm run build        # bản tĩnh trong dist/
```

Chụp lại ảnh cho hướng dẫn và xuất PDF: `npm run screenshots && npm run guide-pdf`.

Đưa lên mạng: mỗi lần push lên `main`, GitHub Actions chạy test rồi đưa `dist/` lên GitHub Pages
(`.github/workflows/deploy.yml`).
