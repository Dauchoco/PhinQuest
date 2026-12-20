# Hoàn tác / Làm lại (Ctrl+Z, Ctrl+Y) — thiết kế ngắn

## Ý định
Chị (phụ huynh) lỡ tay khi chỉnh bài — xoá câu, gộp nhầm, kéo lệch vạch cắt — thì quay lại được ngay, giống thói quen Premiere/CapCut.

## Phạm vi (người dùng đã duyệt "Làm cả hai màn hình")
- **Màn hình cắt video** (Thêm bài): thêm / kéo / xoá vạch cắt, đặt tên đoạn, đánh dấu "Bỏ đoạn".
- **Màn hình cài đặt bài**: tên bài, tên người nói, giọng, ảnh bìa, ô che phụ đề (bật/tắt, kéo, đổi cỡ), và mọi thay đổi ở danh sách câu (người nói, giờ −/+/⦿, lời, tách, gộp, xoá).

## Hành vi
- Ctrl+Z = hoàn tác; Ctrl+Y hoặc Ctrl+Shift+Z = làm lại. Nhận theo phím vật lý (Z/Y) để bộ gõ tiếng Việt không làm sai.
- Hai nút **↶ Hoàn tác** / **↷ Làm lại** trên đầu mỗi màn hình; mờ khi không còn bước nào.
- Một thao tác = một bước: kéo một vạch / kéo ô che từ lúc ấn chuột đến lúc thả = 1 bước; gõ liền trong một ô (từ lúc bấm vào ô) = 1 bước. Thao tác không đổi gì thì không thành bước.
- Đang gõ trong ô chữ: Ctrl+Z để trình duyệt tự lo trong ô đó; ra ngoài ô thì Ctrl+Z hoàn tác cả bước.
- Không hoàn tác: thay file video (đã lưu ngay — các bước cũ giữ nguyên nhưng luôn mang video mới), "Lưu bài", "Tạo bài".
- Nhớ tối đa 100 bước. Xoá lịch sử khi rời màn hình hoặc chọn file video khác. Đang tạo bài thì khoá hoàn tác.
- Sau hoàn tác/làm lại ở màn hình cắt: bỏ chọn vạch (số thứ tự vạch có thể đổi, tránh Delete xoá nhầm).

## Cách làm
Các cách đã cân nhắc:
1. **Lưu ảnh chụp toàn bộ trạng thái mỗi bước (chọn)** — trạng thái nhỏ (vạch cắt; bài + danh sách câu), các hàm sửa đã là hàm thuần trả về đối tượng mới, nên chụp lại rất rẻ và đúng tuyệt đối.
2. Ghi lệnh + lệnh ngược cho từng thao tác — phải viết hàm ngược cho tách/gộp/xoá…, dễ sai, không đáng.
3. Dựa vào undo sẵn có của trình duyệt — chỉ có trong ô chữ, không phủ được nút bấm/kéo.

Phần lõi thuần `src/lesson/history.ts` (createHistory, push có nhóm, undo, redo, breakGroup, mapAll), hook `useHistory`, hook phím `useUndoKeys`, nút `UndoButtons`.

## Để người làm tự quyết
Vị trí chính xác của hai nút, chữ gợi ý, cách so "không đổi gì".
