# Thiết kế: Trang web luyện nói tiếng Anh từ video hội thoại cho bé

Ngày: 2026-12-19
Trạng thái: chờ duyệt (đã qua một vòng rà soát; viết lại theo cách "trang web chạy trong trình duyệt")

## 1. Mục đích và lý do

Một phụ huynh (là giáo viên tiếng Anh) muốn con mình, bé 6–7 tuổi, luyện nói tiếng Anh tại nhà
bằng các video hội thoại ngắn giữa hai người bản xứ. Phụ huynh đưa file video vào (video YouTube thì
phụ huynh tự tải về trước bằng trang web khác), máy tự tách lời thành từng câu, bé nghe rồi nói lại,
máy chấm độ chính xác. Phần cuối là nhập vai: bé đóng một người trong cuộc hội thoại để luyện phản xạ.
Phụ huynh xem bảng thống kê để biết con tiến bộ ra sao và sai ở đâu.

Chỉ một gia đình dùng, trên một máy tính Windows. Bé có lúc học một mình, có lúc có mẹ ngồi cạnh.

**Loại video:** hội thoại giữa đúng hai người, kiểu bài thi nói/nghe tiếng Anh: giọng rõ, không nhạc
nền đáng kể. **Độ chính xác của việc tách lời quan trọng hơn tốc độ**.

**Phụ huynh tự thiết lập một mình** (người làm ở xa, không hỗ trợ trực tiếp được). Người dùng muốn
**càng nhẹ càng tốt**: không phải cài phần mềm nặng.

## 2. Mục tiêu

- Đưa video vào bằng **file trên máy**, chọn đoạn từ phút X đến phút Y; máy tự tách thành từng câu,
  có thời điểm bắt đầu/kết thúc và biết câu đó của người nào (A hay B).
- Phụ huynh xem và sửa kết quả tách, đặt ô che phụ đề, trước khi cho bé học.
- Bé luyện từng câu (Phần 1) và nhập vai (Phần 2); mỗi lần bé nói đều được chấm và lưu lại.
- Phụ huynh có bảng thống kê độ chính xác theo thời gian, từ hay sai, tiến độ từng bài, nghe lại giọng bé;
  tự điều chỉnh cách tính độ chính xác.
- Bé 6–7 tuổi tự dùng được mà không cần người lớn bấm hộ.
- Không phải cài gì: mở một đường link trong trình duyệt là dùng.

## 3. Không làm (non-goals)

- Tải video từ YouTube hay bất kỳ trang nào (phụ huynh tự tải file về).
- Nhiều tài khoản, nhiều học sinh, đăng nhập, máy chủ riêng, đồng bộ giữa nhiều máy.
- Dùng trên điện thoại/máy tính bảng (người dùng đã cân nhắc và quyết định bé chỉ dùng laptop);
  trình duyệt khác Chrome và Edge trên máy tính.
- Bảng xếp hạng, mua bán, quảng cáo.
- Soạn nội dung học ngoài video (bài tập ngữ pháp, từ điển…).
- Chế độ "nói đuổi" (bé nói cùng lúc với video).
- Chạy khi không có mạng (tách lời và chấm điểm đều cần mạng).

## 4. Điều tuyệt đối tránh (anti-goals)

- **Ép bé:** không bắt bé đạt điểm mới được qua câu, không giới hạn số lần thử, không khoá bài.
- **Làm bé nản:** giao diện cho bé không hiện con số phần trăm khô khan hay chữ "SAI" to; dùng sao,
  màu, mặt cười. Con số chi tiết chỉ ở phía phụ huynh.
- **Bé học sai câu:** không cho bài vào thư viện của bé trước khi phụ huynh đã xem màn hình cài đặt
  và bấm "Lưu bài".
- **Giọng bé đi lung tung:** video, bản ghi âm và thống kê chỉ nằm trong trình duyệt trên máy của chị;
  chỉ gửi âm thanh đến Azure để tách lời/chấm điểm. Không có máy chủ riêng nào nhận dữ liệu.
- **Mất dữ liệu âm thầm:** dữ liệu trong trình duyệt có thể bị xoá; phải có sao lưu ra file và nhắc nhở.

## 5. Ràng buộc

- Máy tính Windows ở nhà, Chrome hoặc Edge, có micro, có internet.
- Người dùng không phải dân kỹ thuật, thiết lập một mình theo hướng dẫn tiếng Việt. Mọi lỗi phải có
  thông báo tiếng Việt nói rõ cần làm gì.
- Tách lời và chấm phát âm dùng **Microsoft Azure Speech** với một khoá duy nhất do phụ huynh tự tạo
  và dán vào trang. Chi phí phải gần như bằng không: gói miễn phí 5 giờ âm thanh/tháng, vượt thì khoảng
  1 USD/giờ âm thanh (cần kiểm tra lại giá khi làm hướng dẫn).
- Trang web đặt miễn phí trên GitHub Pages (cần một kho mã GitHub của người dùng). Mã nguồn không chứa
  khoá hay dữ liệu gì của gia đình.
- Toàn bộ giao diện tiếng Việt (phía phụ huynh); phía bé dùng tiếng Việt ngắn gọn + biểu tượng.

## 6. Các cách xây dựng đã cân nhắc

| Cách | Mô tả | Được | Mất |
|---|---|---|---|
| 1. Chương trình cài trên máy, tách lời bằng mô hình chạy trên máy | Bấm đúp biểu tượng, mở giao diện trong trình duyệt | Tách lời miễn phí; không phụ thuộc Azure cho việc tách | Nặng 2–3,5 GB; phải cài; không thử được trên Windows thật; cập nhật phải cài lại |
| 1a. Như trên nhưng mô hình nhỏ hơn | | ~1–1,3 GB | Vẫn phải cài, vẫn khó thử |
| 1b. Như trên nhưng nhờ Azure tách lời | | ~300–400 MB | Vẫn phải cài |
| **2. Trang web chạy trong trình duyệt, Azure lo tách lời + chấm điểm (đã chọn)** | Mở link là dùng; dữ liệu lưu trong trình duyệt | Không cài gì; gần như không tốn dung lượng ngoài bài học; cập nhật tự động khi tải lại trang; thử được toàn bộ trên Chrome trước khi giao | Dữ liệu trong trình duyệt có thể mất nếu xoá dữ liệu duyệt web (→ sao lưu); dùng Azure nhiều hơn chút |
| 3. Trang web có máy chủ riêng | Dùng được nhiều máy | | Cần đăng nhập, tốn phí duy trì, giọng bé nằm trên mạng; không đáng cho một gia đình |

Ban đầu người dùng chọn cách 1 (vì lúc đó cần tải YouTube, mà YouTube chặn máy chủ). Sau khi quyết
định tự tải video về và muốn nhẹ hơn, người dùng chọn **cách 2**.

## 7. Thiết kế

### 7.1. Mở trang và thiết lập lần đầu

- Phụ huynh mở đường link (gợi ý ghim vào thanh dấu trang / tạo lối tắt trên màn hình bằng chức năng
  "Cài đặt trang này như ứng dụng" của Chrome/Edge nếu có).
- Lần đầu mở: màn hình chào → nhập **khoá Azure** và **vùng (region)** → nút "Kiểm tra khoá" (thử một
  lệnh nhỏ, báo rõ đúng/sai bằng tiếng Việt) → cho phép trình duyệt dùng micro, thử micro (nói một câu,
  nghe lại) → xin trình duyệt **giữ dữ liệu cố định** (không tự xoá khi máy đầy).
- Không có khoá thì không thêm bài được (vì tách lời cần Azure); hiện hướng dẫn tạo khoá.
- Trang hiện số phiên bản. Mỗi lần mở trang là bản mới nhất. Dữ liệu cũ phải luôn đọc được ở bản mới
  (có đánh số phiên bản cấu trúc dữ liệu và tự nâng cấp).
- Nếu trình duyệt không phải Chrome/Edge, hoặc thiếu chức năng cần thiết, hiện thông báo khuyên dùng Chrome/Edge.

### 7.1b. Hướng dẫn thiết lập (tài liệu đi kèm)

Một trang hướng dẫn tiếng Việt, từng bước có ảnh chụp màn hình (mở được từ trong trang web, và có bản PDF):
1. Cần gì: máy Windows, Chrome hoặc Edge, micro (hoặc tai nghe có micro), mạng.
2. Mở link, ghim/lối tắt.
3. Tạo tài khoản Microsoft Azure, tạo dịch vụ Speech, chọn vùng phù hợp, lấy khoá; lưu ý về thẻ thanh
   toán, gói miễn phí, và cách đặt cảnh báo/giới hạn chi tiêu để không bị tính tiền ngoài ý muốn.
4. Dán khoá, kiểm tra khoá, cho phép micro, thử micro.
5. Thêm bài đầu tiên: nhắc tải video YouTube về trước thành file; chọn file, chọn đoạn phút, chờ tách,
   sửa câu, đặt ô che phụ đề, lưu bài.
6. Cho bé học: Phần 1, Phần 2. Xem bảng thống kê, chỉnh cách tính điểm.
7. **Sao lưu và khôi phục** (và vì sao quan trọng: không dùng "Xoá dữ liệu duyệt web" cho trang này).
8. Xử lý sự cố: không nghe micro, khoá Azure báo lỗi / hết hạn mức miễn phí, file video không mở được,
   tách lời báo lỗi, trang báo hết chỗ lưu.

### 7.2. Thêm video

Phụ huynh chọn hoặc kéo thả file video (mp4, webm, mov…; định dạng nào Chrome/Edge không phát được thì
báo rõ và gợi ý tải lại dạng mp4).

0. **Chọn đoạn cần lấy (từ phút X đến phút Y)**: không bắt buộc, mặc định lấy cả video. Xem trước
   video và đặt điểm đầu/cuối bằng nút "đặt tại đây" hoặc gõ phút:giây. Chỉ đoạn đã chọn được dùng
   cho bài. Từ một video dài có thể tạo nhiều bài bằng cách thêm nhiều lần với các đoạn khác nhau.
1. Lưu video của bài vào trình duyệt (chỉ phần cần thiết nếu làm được, để đỡ tốn chỗ; file gốc của phụ
   huynh không bị đụng tới).
2. Lấy âm thanh của đoạn đã chọn, gửi Azure để nhận giọng nói tiếng Anh **có thời điểm từng từ** và
   **phân biệt người nói (tối đa 2 người)**. Video luôn có đúng hai người. Chia thành câu theo dấu câu.
   Nếu Azure không chắc ai nói, dùng giả định hội thoại xen kẽ. Phụ huynh sửa được.
3. Hiện thanh tiến trình tiếng Việt ("Đang chuẩn bị video… Đang nghe lời thoại…"). Có thể huỷ.
   Nếu phụ huynh đóng tab khi đang tách thì trình duyệt hỏi xác nhận; đóng thật thì phải làm lại bước này.
4. Xong thì mở **màn hình cài đặt bài**. Bài chưa "Lưu" thì chưa xuất hiện với bé.

Lỗi phải nói rõ bằng tiếng Việt và cách xử lý: file không phải video / định dạng không hỗ trợ, file hỏng
hoặc tải dở, video không có tiếng, không nghe ra lời tiếng Anh nào, mất mạng, khoá Azure sai hoặc hết
hạn mức, đoạn quá dài so với giới hạn của Azure (khi đó tự chia nhỏ hoặc báo chọn đoạn ngắn hơn).

### 7.3. Màn hình cài đặt bài (khi thêm và sửa lại bất cứ lúc nào)

- Tên bài, ảnh bìa (lấy tự động một khung hình, đổi được), tên hai vai (mặc định "A", "B").
- **Danh sách câu**: số thứ tự, người nói (A/B, đổi bằng một cú bấm), thời gian bắt đầu–kết thúc,
  lời thoại. Mỗi dòng có: nghe thử, sửa chữ, chỉnh thời điểm bắt đầu/kết thúc (nhích ±0,1 giây hoặc
  "đặt tại vị trí đang phát"), tách đôi (chọn chỗ tách trong câu), gộp với câu trên, xoá.
- **Che phụ đề**: công tắc bật/tắt; khi bật, một ô chữ nhật xám hiện trên video, phụ huynh kéo để
  đặt vị trí và kéo góc để đổi kích thước. Lưu theo tỷ lệ khung hình video để đúng ở mọi cỡ cửa sổ.
  Ô che áp dụng ở cả Phần 1 và Phần 2.
- Nút "Lưu bài". Sửa lại một bài đã có kết quả của bé: kết quả cũ vẫn giữ, gắn với câu tương ứng
  nếu còn; câu bị xoá thì kết quả của câu đó vẫn còn trong thống kê tổng.

### 7.4. Phía bé: thư viện bài

Lưới các bài: ảnh bìa, tên, thanh % câu đã đạt. Bấm vào bài thì chọn: **Luyện từng câu** hoặc
**Nhập vai** (chọn vai, mặc định vai B, hiện tên vai đã đặt). Chữ to, nút to, ít chữ.

### 7.5. Phần 1: Luyện từng câu

Với mỗi câu:
1. Video phát đúng đoạn của câu rồi dừng (ô che phụ đề nếu bật). Chữ của câu hiện **sau** khi nghe xong.
2. Micro tự bật, hiện "Đến lượt con nói!" và hiệu ứng sóng âm. **Không tự dừng khi bé im lặng**
   (người dùng không muốn): bé nói xong thì bấm nút to "Xong". Chỉ có một giới hạn an toàn 30 giây cho
   một lần nói. Bấm "Xong" mà máy không nghe thấy tiếng nào thì nhắc bé nói lại.
3. Chấm điểm: mỗi từ tô xanh (đúng), cam (gần đúng), đỏ (sai/thiếu). Câu được 1–5 sao.
   **Đạt khi điểm câu ≥ 70%** (con số không hiện cho bé, chỉ sao + dấu ✔).
4. Nút: **Nghe lại**, **Nghe chậm** (0,75×), **Nói lại**, **Tiếp →**, và **← Câu trước**.
   Bấm vào một từ đỏ/cam để nghe riêng từ đó bằng giọng gốc trong video.
5. Không ép: bé luôn bấm Tiếp được. Thanh tiến trình trên cùng hiện từng câu: xanh (đã đạt),
   cam (đã thử nhưng < 70%), xám (chưa thử); bấm vào ô nào để nhảy đến câu đó.
6. Hết bài: màn hình chúc mừng + nút **"Ôn lại câu chưa đạt"** (chỉ đi qua các câu cam/xám).

Điểm "đạt" của một câu = lần thử tốt nhất. Mọi lần thử đều được lưu **ngay khi chấm xong**, nên đóng
tab giữa bài không mất gì.

### 7.6. Phần 2: Nhập vai

- Bé chọn vai trước khi bắt đầu (mặc định B). Nếu video có hơn hai người, bé chọn một vai, các vai
  còn lại máy phát.
- Vòng lặp: video phát câu của vai kia rồi dừng → hiện chữ câu của vai bé → micro tự bật, bé nói →
  chấm điểm, hiện sao và từ tô màu → bé bấm **Tiếp tục ▶** → video phát câu tiếp theo của vai kia.
- Không tự phát câu gốc của vai bé; có nút **Nghe mẫu** nếu bé muốn nghe. Có **Nói lại**.
- Nếu hai câu liên tiếp đều của vai kia thì phát liền nhau; hai câu liên tiếp của vai bé thì hỏi lần lượt.
- Kết quả nhập vai được lưu riêng (đánh dấu là Phần 2) để bảng thống kê so sánh được với Phần 1.

### 7.7. Bảng thống kê cho phụ huynh

Vào bằng một nút riêng ở góc (ví dụ "Dành cho mẹ"), không cần mật khẩu (chỉ một gia đình).

- Chọn khoảng thời gian: tuần này / tháng này / tất cả.
- Thẻ số: độ chính xác trung bình (so với kỳ trước), số buổi luyện, tổng thời gian luyện,
  số câu đã đạt.
- Biểu đồ độ chính xác theo ngày, tách Phần 1 và Phần 2.
- **Từ bé hay nói sai**: danh sách từ, số lần sai/số lần nói; bấm vào nghe giọng gốc và giọng bé.
- **Từng bài**: % câu đạt, điểm trung bình, lần luyện gần nhất. Bấm vào bài: danh sách câu, điểm
  tốt nhất, số lần thử, nghe lại từng bản ghi của bé.
- Xoá bản ghi âm: xoá từng bản, hoặc "xoá tất cả bản ghi cũ hơn X ngày". Điểm số vẫn giữ.

### 7.8. Chấm điểm

- Dùng dịch vụ chấm phát âm của Microsoft Azure (Pronunciation Assessment), có câu mẫu là lời thoại
  đã sửa của câu đó; lấy điểm của câu và điểm từng từ (kể cả từ bị thiếu, thừa).
- Giọng chuẩn để chấm (Mỹ en-US hoặc Anh en-GB) chọn theo từng bài trong màn hình cài đặt bài,
  mặc định en-US.
- Mỗi lần bé nói, luôn xin dịch vụ đủ bốn điểm thành phần và lưu lại hết: **phát âm** (đúng âm),
  **đầy đủ** (nói đủ từ), **trôi chảy** (không ngắc ngứ), **ngữ điệu** (lên xuống giọng, nhấn nhá).
- **"Độ chính xác" của câu do phụ huynh tự điều chỉnh** trong màn hình cài đặt (phía phụ huynh):
  mỗi thành phần có công tắc bật/tắt và thanh kéo "mức quan trọng". Độ chính xác = trung bình có trọng
  số của các thành phần đang bật (0–100).
  - Mặc định: bật phát âm + đầy đủ, tắt trôi chảy + ngữ điệu (hai thứ này thường kéo điểm trẻ 6–7 tuổi
    xuống thấp). Có nút "Về mặc định".
  - Có vài mức có sẵn để chọn nhanh, ví dụ "Mới bắt đầu" (phát âm + đầy đủ), "Nâng cao" (cả bốn).
  - Hiện ví dụ trực tiếp khi kéo: "Với cách tính này, câu gần nhất của bé được 76%".
  - Đổi cách tính thì mọi điểm cũ, trạng thái "đạt", sao và bảng thống kê được **tính lại** từ các
    điểm thành phần đã lưu, để biểu đồ luôn so sánh cùng một thước đo.
- Ngưỡng đạt mặc định 70, chỉnh được ở cùng màn hình.
- Bảng thống kê có thêm một biểu đồ nhỏ cho từng thành phần, để phụ huynh thấy bé yếu ở mặt nào.
- Theo tài liệu của Microsoft, điểm ngữ điệu chỉ có khi chấm theo giọng Mỹ (en-US). Bài chấm theo giọng
  Anh (en-GB) thì bỏ thành phần ngữ điệu khỏi công thức và ghi chú nhỏ cho phụ huynh ở màn hình cách tính.
- Kỳ vọng về độ chính xác: tách lời từ video giọng rõ rất chính xác (sai nhiều nhất là gán người nói ở
  câu rất ngắn). Chấm giọng trẻ em kém chắc chắn hơn; điểm dùng để theo dõi tiến bộ, không phải phán
  quyết tuyệt đối. Hướng dẫn khuyên tuần đầu phụ huynh tự nói thử rồi chỉnh mốc đạt/cách tính.
- Không có mạng hoặc lỗi dịch vụ: vẫn lưu bản ghi, báo nhẹ "Chưa chấm được, sẽ chấm sau", và
  tự chấm lại khi có mạng.

### 7.9. Dung lượng

- Không cài gì. Trang web tải về khi mở chỉ vài MB (trình duyệt tự lưu đệm).
- Dung lượng chỉ là dữ liệu bài học nằm trong trình duyệt:

| Phần | Dung lượng ước tính |
|---|---|
| Mỗi bài (đoạn video 3–5 phút) | khoảng 20–60 MB |
| Bản ghi giọng bé (nén) | khoảng 20–50 MB mỗi tháng nếu luyện mỗi ngày |

- Bảng thống kê có dòng "Đã dùng X MB"; gợi ý xoá bản ghi cũ hoặc bài không dùng khi gần đầy.

### 7.10. Dữ liệu, sao lưu, khôi phục

- Tất cả lưu trong trình duyệt trên máy của chị: video các bài, bài/câu/cài đặt, lượt thử và điểm
  (kèm điểm thành phần gốc), bản ghi giọng bé, cài đặt cách tính điểm.
- Khoá Azure lưu trong trình duyệt, **không** đưa vào file sao lưu (khôi phục xong thì dán lại khoá).
- **Sao lưu:** nút xuất ra một file. Hai lựa chọn: "Đầy đủ" (kèm video và bản ghi, nặng) và "Gọn" (chỉ
  bài/câu/điểm/cài đặt, nhẹ; video phải chọn lại file khi khôi phục). Ghi ngày giờ vào tên file.
- **Khôi phục:** chọn file sao lưu; nếu đã có dữ liệu thì hỏi "thay thế" hay "gộp".
- **Nhắc sao lưu:** nếu quá 7 ngày chưa sao lưu và có dữ liệu mới, hiện nhắc nhẹ ở phía phụ huynh.

## 8. Phần quyết định để lại cho người xây dựng

- Ngôn ngữ, thư viện, cách tổ chức mã, cách dựng và đưa lên GitHub Pages.
- Cách gọi Azure từ trình duyệt để tách lời có phân biệt người nói (ví dụ dịch vụ "fast transcription"
  có diarization; nếu không gọi được trực tiếp từ trình duyệt thì dùng bộ thư viện Speech SDK cho
  JavaScript với chức năng phân biệt người nói). **Việc đầu tiên khi bắt đầu làm là kiểm tra điều này
  chạy được thật**; nếu cả hai không được thì dừng lại báo người dùng.
- Cách cắt/lưu đoạn video trong trình duyệt, định dạng bản ghi âm, cách nhận biết bé có nói hay không.
- Cách chia câu từ kết quả của Azure.
- Cách lấy âm thanh của riêng một từ để bé nghe (khi phụ huynh đã sửa chữ của câu, thời điểm từng từ
  có thể lệch; được phép ẩn nút nghe từ nếu không chắc).
- Ngưỡng màu từ, quy đổi sao, giao diện cụ thể (theo các phác thảo đã trao đổi).
- Cách thử tự động (trình duyệt Chrome với micro giả và Azure giả lập), và một lần thử thật với Azure
  nếu có khoá để thử.

## 9. Những gì Claude tự quyết, người dùng cần xem lại

- Bài mới chỉ hiện cho bé sau khi phụ huynh bấm "Lưu bài".
- Bảng thống kê không đặt mật khẩu.
- Video có hơn hai người: bé chọn một vai, máy phát các vai còn lại (dù video dự kiến luôn có hai người).
- Cách tính "độ chính xác": công tắc + thanh kéo cho bốn thành phần, mặc định chỉ phát âm + đầy đủ;
  đổi cách tính thì tính lại toàn bộ điểm cũ.
- Giọng chuẩn chấm điểm chọn theo từng bài (Mỹ/Anh), mặc định Mỹ.
- Chỉ hỗ trợ Chrome và Edge trên máy tính.
- Trang web đặt trên GitHub Pages (miễn phí, mã nguồn công khai nhưng không chứa dữ liệu của gia đình).
- Khoá Azure không nằm trong file sao lưu.
- Sao lưu có hai loại "Đầy đủ" và "Gọn"; nhắc sao lưu sau 7 ngày.
- Hướng dẫn thiết lập có phần tạo tài khoản Azure và đặt cảnh báo/giới hạn chi tiêu.

## 10. Thay đổi ngày 20/12/2026: nghe và chấm ngay trên máy (thay Azure)

**Lý do:** người dùng không tạo được tài khoản Azure (cả gói dùng thử lẫn Pay-as-you-go đều bị từ chối).
Người dùng chọn "Miễn phí trên máy". Phần này **thay thế** mọi chỗ ở trên nói Azure là bắt buộc.

- **Bộ nghe giọng nói** là mô hình Whisper `onnx-community/whisper-base.en_timestamped` (bản lượng tử hoá q8,
  khoảng 80 MB), chạy trong trình duyệt bằng `@huggingface/transformers` (WASM), trong một Web Worker để giao diện
  không bị đơ. Tải một lần từ Hugging Face rồi trình duyệt giữ lại (trang vẫn cần mạng để mở, vì không có service worker). Các file
  chạy mô hình (onnxruntime WASM) đi kèm trang, không tải từ CDN ngoài. Âm thanh không rời khỏi máy.
- **Tách lời video:** Whisper chép lời kèm thời gian từng từ; chia câu theo dấu câu như cũ.
  **Phân biệt người nói:** Whisper không làm việc này. Máy tự đoán bằng cách đo cao độ và âm sắc của từng câu
  rồi chia làm hai nhóm; nếu hai nhóm quá giống nhau thì xếp xen kẽ A, B, A, B. Phụ huynh sửa ở màn hình cài đặt bài
  (đã có nút đổi người nói).
- **Chấm bé nói:** máy đưa câu mẫu vào Whisper cùng tiếng bé và đo mức "khớp" của từng từ trong câu mẫu với tiếng bé
  (xác suất mô hình gán cho đúng từ đó). Từ nói đúng có xác suất cao; nói sai hoặc bỏ sót thì thấp.
  - Điểm từng từ = đổi xác suất ra thang 0–100 (xác suất 1 → 100, 0,1 → 60, 0,01 → 20).
  - **Phát âm đúng** = trung bình điểm các từ. **Nói đủ từ** = tỷ lệ từ có điểm từ 25 trở lên.
  - **Trôi chảy** (ước tính) = trừ điểm cho mỗi chỗ ngập ngừng dài hơn 0,6 giây giữa lúc bé đang nói (đo bằng độ to).
  - **Ngữ điệu**: không đo được khi chấm trên máy (để trống; công thức tự bỏ qua; màn hình cách tính điểm ghi chú).
  - Màu từ và sao giữ như cũ.
- **Giọng chấm** en-US/en-GB: mô hình chỉ có một loại tiếng Anh; lựa chọn chỉ còn tác dụng khi dùng Azure.
- **Azure trở thành tuỳ chọn** ("Chấm bằng Azure, không bắt buộc"): ai có khoá thì bật lên để chấm kỹ hơn và có ngữ điệu.
  Mặc định: chấm trên máy.
- **Thiết lập lần đầu:** bước "Khoá Azure" đổi thành "Tải bộ nghe giọng nói" (có thanh tiến độ, nói rõ khoảng 80 MB,
  chỉ tải một lần). Sau đó vẫn thử micro và xin giữ dữ liệu.
- **Thời gian:** tách 10 phút video mất vài phút tuỳ máy; chấm một câu khoảng 2–4 giây.
- **Hướng dẫn:** mục 3 đổi thành tải bộ nghe giọng nói; cách tạo khoá Azure chuyển thành phụ lục "không bắt buộc".
- **Kỳ vọng độ chính xác:** tách lời video giọng rõ rất tốt (đã thử). Chấm giọng trẻ em kém chắc chắn hơn Azure,
  nhất là phát âm gần đúng; điểm dùng để theo dõi tiến bộ. Phụ huynh chỉnh mốc đạt như cũ.
