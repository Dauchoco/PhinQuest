# Luyện nói tiếng Anh

Trang web giúp bé 6–7 tuổi luyện nói tiếng Anh theo video hội thoại của hai người bản xứ.
Phụ huynh thêm video, Azure Speech tự tách từng câu; bé nghe rồi nói lại và được chấm phát âm;
cuối bài bé đóng vai một người trong video. Phụ huynh xem thống kê và tự chỉnh cách tính điểm.

- Chạy hoàn toàn trong trình duyệt (Chrome/Edge trên máy tính). Dữ liệu nằm trong IndexedDB của máy,
  sao lưu/khôi phục bằng file .zip. Không có máy chủ riêng.
- Hướng dẫn cho người dùng: mở trang rồi vào `#/huong-dan` (có bản PDF trong `public/huong-dan/`).
- Hướng dẫn tạo khoá Azure chi tiết: `docs/huong-dan-tao-khoa-azure.md`.
- Thiết kế: `docs/superpowers/specs/2026-12-19-luyen-noi-tieng-anh-design.md`.

## Phát triển

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # test đơn vị (Vitest)
npx playwright test --trace off   # test đầu-cuối, Azure giả và micro giả
npm run build        # bản tĩnh trong dist/
```

Chụp lại ảnh cho hướng dẫn và xuất PDF: `npm run screenshots && npm run guide-pdf`.

Đưa lên mạng: mỗi lần push lên `main`, GitHub Actions chạy test rồi đưa `dist/` lên GitHub Pages
(`.github/workflows/deploy.yml`).
