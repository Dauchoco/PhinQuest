# Cắt một video thành nhiều bài

## Vì sao
Chị có file mp4 chứa nhiều đoạn hội thoại khác chủ đề. Hiện mỗi lần "Thêm bài" chỉ tạo được một bài (ô Từ… Đến…),
muốn tách 5 chủ đề phải chọn file và gõ giờ 5 lần. Chị muốn cắt ngay trong app như Premiere/CapCut, mỗi đoạn thành một bài.

## Mục tiêu
- Trang "Thêm bài": thay ô Từ… Đến… bằng **thanh thời gian** dưới video. Không cắt gì → cả file là 1 bài như hiện nay.
- Đưa chuột lên thanh: hiện vạch mờ kèm giờ (phút:giây) tại chỗ chuột. Bấm vào thanh → video nhảy tới đó.
- **Phím tắt S** (hoặc nút "✂ Cắt tại đây (S)"): khi chuột đang ở trên thanh thì cắt đúng chỗ chuột; không thì cắt ở chỗ video đang phát.
  Phím ← / → lùi/tiến 1 giây; Space phát/dừng. Phím tắt không chạy khi đang gõ trong ô chữ.
- Vạch cắt kéo được để chỉnh; bấm vào vạch rồi nhấn Delete (hoặc nút × trên vạch) để bỏ vạch.
- **Danh sách đoạn** dưới thanh: mỗi đoạn có ô tên (mặc định "<tên file> – phần N"), giờ bắt đầu–kết thúc, độ dài,
  nút "▶ Nghe thử" (phát đúng đoạn đó), ô "Bỏ đoạn này" (mở đầu, quảng cáo…). Đoạn bị bỏ hiện mờ trên thanh.
- Kiểm tra từng đoạn: dài hơn 15 phút, hoặc ngắn hơn 3 giây → báo ngay trên đoạn đó, nút tạo bài bị khoá.
  Giới hạn file gốc 60 phút giữ nguyên.
- Nút **"Tạo N bài"** (N = số đoạn không bị bỏ): tách lời lần lượt từng đoạn, hiện "Đang làm bài 2/3: <tên>" và các bước như hiện nay.
  Video chỉ lưu một lần cho mọi bài. Huỷ giữa chừng: bài đã xong được giữ, bài đang làm bỏ đi.
- Xong: 1 bài → mở trang cài đặt bài như hiện nay. Nhiều bài → màn "Đã tạo N bài" liệt kê từng bài với nút "Mở để kiểm tra";
  mỗi bài vẫn là nháp tới khi chị bấm "Lưu bài" (như hiện nay).
- Hướng dẫn: cập nhật phần Thêm bài (cách cắt, phím S), ảnh chụp và PDF.

## Không làm
- Không xuất file video mới, không chia sẻ.
- Không gợi ý chỗ cắt tự động.
- Không đổi cách lưu dữ liệu.

## Cách làm đã chọn
- Thanh cắt nằm ngay trong trang "Thêm bài" (chọn) — một chỗ duy nhất để thêm bài. Bỏ: trang riêng "Cắt video" (hai lối vào gần giống nhau).
- Cắt bằng chuột + phím S (chị chọn). Bỏ: gợi ý chỗ cắt theo khoảng im lặng hoặc theo nội dung.

## Để người làm tự quyết
- Logic đoạn/vạch cắt là hàm thuần trong src/lesson (kiểm thử đơn vị); thanh thời gian là component riêng trong src/ui/parent.
- Có đọc tiếng cả file một lần cho mọi đoạn hay đọc từng đoạn — chọn cách đủ nhanh và không tốn bộ nhớ.
