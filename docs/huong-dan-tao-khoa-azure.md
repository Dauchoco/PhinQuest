# Hướng dẫn tạo khoá Azure Speech (từ đầu)

**Không bắt buộc.** Trang web đã tự nghe và chấm ngay trên máy, miễn phí, không cần khoá. Khoá Azure chỉ dùng
khi muốn chấm bằng dịch vụ Microsoft (kỹ hơn, có thêm điểm ngữ điệu). Có khoá rồi thì vào
"Chỗ của mẹ → Azure (tuỳ chọn)", dán khoá, bấm "Kiểm tra khoá" rồi tích "Chấm bằng Azure".
Làm một lần, mất khoảng 15–20 phút.

> Giao diện của Microsoft đôi khi đổi chữ hoặc vị trí nút. Nếu không thấy đúng chữ như dưới đây,
> tìm nút có ý nghĩa tương tự. Hướng dẫn ghi tên tiếng Anh vì trang Azure thường hiện tiếng Anh.

---

## Bước 0: Chuẩn bị

- **Một tài khoản Microsoft** (email Outlook/Hotmail, hoặc bất kỳ email nào đã đăng ký tài khoản Microsoft).
  Chưa có thì tạo ở bước 1.
- **Số điện thoại** để nhận mã xác minh qua SMS.
- **Thẻ Visa hoặc Mastercard** (thẻ tín dụng hoặc thẻ ghi nợ quốc tế, **không** dùng thẻ trả trước).
  Microsoft giữ tạm khoảng 1 USD để xác minh rồi hoàn lại. Thẻ chỉ bị trừ tiền nếu bạn chủ động
  nâng cấp và dùng vượt mức miễn phí.

---

## Bước 1: Tạo tài khoản Azure miễn phí

1. Vào **https://azure.microsoft.com/free**
2. Bấm **Try Azure for free** (hoặc **Start free** / **Get started for free**).
3. Đăng nhập bằng tài khoản Microsoft. Chưa có thì bấm **Create one!** và làm theo.
4. Điền thông tin:
   - **Country/Region**: Vietnam
   - Họ tên, email, **số điện thoại** → bấm **Text me** → nhập mã nhận qua SMS → **Verify code**.
5. Nhập thông tin thẻ (số thẻ, ngày hết hạn, CVV, tên chủ thẻ, địa chỉ).
6. Tích ô đồng ý điều khoản → **Sign up**.
7. Chờ vài phút. Xong sẽ vào trang quản lý **Azure portal** (https://portal.azure.com).

### Nếu báo "We couldn't complete your sign-up"

Gói dùng thử miễn phí chỉ dành cho người **chưa từng có** tài khoản Azure nào, và Microsoft hay từ chối
mà không nói rõ lý do. Thử theo thứ tự:

1. Kiểm tra địa chỉ thanh toán khớp với địa chỉ ngân hàng đang lưu, thẻ đã mở thanh toán quốc tế/trực tuyến,
   không dùng thẻ ảo hay thẻ trả trước.
2. Thử trình duyệt khác (hoặc cửa sổ ẩn danh), tắt VPN nếu có.
3. Vẫn lỗi thì **bỏ gói dùng thử, đăng ký thẳng gói Pay-as-you-go** (trả theo dùng):
   https://azure.microsoft.com/pricing/purchase-options/pay-as-you-go
   Không có 200 USD dùng thử, nhưng **dịch vụ Speech gói Free F0 vẫn miễn phí** như bình thường.
   Chỉ cần ở Bước 2 chọn đúng **Free F0** (không chọn **Standard S0**), và vẫn làm Bước 4 (cảnh báo chi tiêu) cho yên tâm.
   Đăng ký kiểu này thì bỏ qua Bước 5.

**Về tiền:** tài khoản mới có 200 USD dùng thử trong 30 ngày. Dịch vụ giọng nói gói **Free F0**
thì miễn phí lâu dài (khoảng 5 giờ âm thanh mỗi tháng). Xem thêm Bước 5 về việc sau 30 ngày.

---

## Bước 2: Tạo dịch vụ Speech

1. Ở **https://portal.azure.com**, gõ **Speech** vào ô tìm kiếm trên cùng.
2. Chọn **Speech services** (biểu tượng micro).
   ⚠ **Không** chọn "Azure AI Foundry", "Foundry" hay "Azure AI services multi-service":
   các loại đó không có gói miễn phí.
3. Bấm **+ Create** (hoặc **Create Speech services**).
4. Điền trang **Basics**:
   | Ô | Điền |
   |---|---|
   | **Subscription** | để mặc định (thường là "Azure subscription 1") |
   | **Resource group** | bấm **Create new**, gõ `luyen-noi`, bấm OK |
   | **Region** | **Southeast Asia** (gần Việt Nam) |
   | **Name** | một tên chưa ai dùng, chỉ chữ thường, số và dấu gạch ngang, ví dụ `luyen-noi-nhaminh` (nếu báo trùng thì thêm số) |
   | **Pricing tier** | **Free F0** |

   Nếu **Free F0** bị mờ, không chọn được:
   - hoặc vùng đó đã hết suất miễn phí → đổi **Region** sang **East US** rồi chọn lại;
   - hoặc tài khoản đã có một dịch vụ Speech miễn phí rồi (mỗi tài khoản chỉ được một) → dùng luôn dịch vụ cũ.
5. Bấm **Review + create**, chờ dòng "Validation passed", rồi bấm **Create**.
6. Chờ khoảng 1 phút đến khi hiện **Your deployment is complete** → bấm **Go to resource**.

---

## Bước 3: Lấy khoá và vùng

1. Trong trang dịch vụ vừa tạo, ở menu bên trái tìm **Resource Management** → **Keys and Endpoint**.
2. Bạn sẽ thấy:
   - **KEY 1** và **KEY 2**: hai khoá dùng như nhau. Bấm biểu tượng **copy** cạnh **KEY 1**.
   - **Location/Region**: ví dụ `southeastasia`. Ghi lại chữ này.
3. Khi trang web học tiếng Anh hỏi, dán **KEY 1** vào ô "Khoá Azure" và chọn vùng giống **Location/Region**.

**Giữ khoá như mật khẩu:**
- Không đăng lên mạng, không gửi vào nhóm chat.
- Lỡ để lộ: quay lại **Keys and Endpoint**, bấm **Regenerate Key 1**. Khoá cũ hết tác dụng ngay,
  dán khoá mới vào trang web.

---

## Bước 4: Đặt cảnh báo chi tiêu (để yên tâm không bị tính tiền bất ngờ)

1. Gõ **Cost Management** vào ô tìm kiếm trên cùng → mở **Cost Management**.
2. Menu trái: **Budgets** → **+ Add**.
3. Điền:
   - **Name**: `canh-bao`
   - **Reset period**: Monthly
   - **Amount**: `2` (USD)
4. Bấm **Next**. Ở **Alert conditions**: Type **Actual**, **% of budget** `50`. Thêm một dòng `100`.
5. **Alert recipients (email)**: điền email của bạn → **Create**.

Khi tiền dùng chạm 1 USD hoặc 2 USD, Microsoft gửi email báo. Lưu ý: đây là **cảnh báo**, Azure không
tự dừng dịch vụ. Nhưng với gói Free F0 thì không bị tính tiền: hết 5 giờ miễn phí trong tháng, dịch vụ
chỉ tạm ngừng đến tháng sau (trang web sẽ báo "Chưa chấm được, sẽ chấm sau").

---

## Bước 5: Sau 30 ngày dùng thử

(Bỏ qua bước này nếu bạn đã đăng ký thẳng gói Pay-as-you-go.)

Microsoft yêu cầu **nâng cấp lên Pay-as-you-go** trong vòng 30 ngày, nếu không tài khoản và dịch vụ sẽ
bị tắt (kể cả gói Free F0).

1. Khi portal hiện dòng nhắc nâng cấp (hoặc gõ **Subscriptions** → chọn subscription → **Upgrade**), bấm **Upgrade**.
2. Chọn hình thức hỗ trợ **Basic** (miễn phí) → **Upgrade**.

Sau khi nâng cấp, gói **Free F0** vẫn miễn phí như cũ. Thẻ chỉ bị trừ tiền nếu bạn tự đổi dịch vụ sang
gói trả phí (S0) và dùng vượt mức.

---

## Bước 6: Đưa khoá cho Claude để thử (chỉ dành cho người làm ứng dụng)

Khi Claude hiện **khung nhập khoá an toàn**, dán **KEY 1** vào khung đó. **Đừng dán khoá vào khung chat.**
Thử xong, nếu muốn, bạn có thể bấm **Regenerate Key 1** để đổi khoá trước khi đưa chị dùng, hoặc để chị
tự tạo tài khoản riêng theo đúng hướng dẫn này.

---

## Gặp lỗi?

| Hiện tượng | Cách xử lý |
|---|---|
| Thẻ bị từ chối khi đăng ký | Gọi ngân hàng mở chức năng thanh toán quốc tế/trực tuyến, hoặc dùng thẻ khác |
| "We couldn't complete your sign-up" | Xem mục "Nếu báo We couldn't complete your sign-up" ở Bước 1: đăng ký thẳng Pay-as-you-go, rồi chọn gói Speech **Free F0** |
| Không nhận được SMS | Bấm **Call me** để nhận cuộc gọi đọc mã |
| "Free F0" bị mờ | Đổi vùng sang **East US**, hoặc kiểm tra đã có dịch vụ Speech miễn phí khác chưa |
| Trang web báo "Khoá không đúng" | Kiểm tra đã copy đủ KEY 1 và chọn đúng vùng như **Location/Region** |
| Trang web báo "Hết lượt miễn phí tháng này" | Chờ sang tháng, hoặc đổi dịch vụ sang gói S0 (trả phí theo dùng, khoảng 1 USD mỗi giờ âm thanh) |

Nguồn tham khảo của Microsoft:
- Tài khoản miễn phí: https://azure.microsoft.com/free
- Câu hỏi thường gặp về dùng thử: https://azure.microsoft.com/pricing/free-trial-faq/
- Xử lý lỗi khi đăng ký Azure: https://learn.microsoft.com/azure/cost-management-billing/troubleshoot-subscription/troubleshoot-azure-sign-up
- Bảng giá dịch vụ giọng nói: https://azure.microsoft.com/pricing/details/speech/
- Tạo dịch vụ Speech: https://learn.microsoft.com/en-us/training/modules/create-speech-enabled-apps/2-create-speech-service
