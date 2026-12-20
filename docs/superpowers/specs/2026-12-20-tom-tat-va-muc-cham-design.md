# Tóm tắt cho mẹ và chỉnh mức chấm theo giọng con

## Vì sao
Chị (giáo viên tiếng Anh) muốn mở "Chỗ của mẹ" là nắm ngay tình hình của con mà không phải đọc biểu đồ (8),
và chỉnh mức chấm hợp với giọng thật của con để bé không bị chấm quá khắt khe, thấy mình làm được nên muốn học tiếp (9).

## Mục tiêu
- Thẻ "Tóm tắt" ở đầu trang Thống kê, đổi theo Tuần này / Tháng này / Tất cả:
  - "Tuần này con luyện N buổi, nói M lượt, đạt thêm K câu." (K = số câu đạt ở Phần 1 trong khoảng, như ô hiện có).
  - Câu khó nhất: câu chưa đạt mốc, đã thử ≥ 2 lượt đã chấm trong khoảng, điểm tốt nhất thấp nhất (hoà thì câu có nhiều lượt hơn). Mọi câu đều đã đạt thì không hiện dòng này.
    Hiện điểm tốt nhất, nút "🔈 Giọng mẫu" (phát đoạn câu trong video; ẩn nếu bài thiếu video) và "🎤 Giọng con" (lượt gần nhất của câu đó còn bản ghi).
  - Từ hay sai: tối đa 3 từ đầu của troubleWords trong khoảng.
  - Lượt gần nhất: câu, điểm (hoặc "chờ chấm"), nút "▶ Nghe" nếu còn bản ghi.
  - Khoảng không có lượt nào: "Tuần này / Tháng này con chưa luyện." ("Tất cả": "Con chưa luyện bài nào."). Con chưa từng luyện thì không hiện thẻ, chỉ giữ lời nhắc sẵn có.
- Trang "Cách tính":
  - Mức chọn nhanh mới "Dễ (bé mới tập)": như "Mới bắt đầu" nhưng mốc đạt 55.
  - Danh sách điểm 10 lượt đã chấm gần nhất của con theo cách tính đang chỉnh, và dòng "Với mốc này, con đạt X/10 lượt", đổi ngay khi kéo.
- Sao tính theo mốc đạt: điểm ≥ mốc → ít nhất 4 sao; ≥ mốc + (100 − mốc)/2 → 5 sao; dưới mốc chia 1–3 sao theo tỉ lệ điểm/mốc
  (< mốc·4/7 → 1, < mốc·11/14 → 2, còn lại 3). Với mốc 70 ra đúng các ngưỡng cũ 40/55/70/85.
- Hướng dẫn: thêm đoạn "Tuần đầu cho con nói vài bài, rồi vào Cách tính xem điểm thật của con để chọn mốc đạt."

## Không làm
- Bước "Thử giọng con" riêng (Cách B).
- Đổi cách lưu dữ liệu.

## Cách làm đã chọn
- Cách A (chọn): chỉnh mốc dựa trên điểm thật của con đã có. Không bắt bé nói thêm.
- Cách B (bỏ): màn "Thử giọng con", mẹ đánh dấu câu đúng rồi app gợi ý mốc. Chính xác hơn nhưng thêm màn và cần con ngồi cùng.

## Để người làm tự quyết
- Bố cục và chữ chi tiết của thẻ Tóm tắt; tính toán đặt trong src/scoring/stats.ts để kiểm thử được.
- Lời khen trên màn bé đi theo số sao như hiện nay.
