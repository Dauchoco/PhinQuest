import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const IMG = 'huong-dan/img/';

function Shot({ name, alt }: { name: string; alt: string }) {
  return (
    <figure className="guide-shot">
      <img src={IMG + name} alt={alt} loading="lazy" />
      <figcaption>{alt}</figcaption>
    </figure>
  );
}

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="guide-section">
      <h2>{n}. {title}</h2>
      {children}
    </section>
  );
}

const TOC = [
  ['can-gi', 'Cần chuẩn bị gì'],
  ['mo-trang', 'Mở trang và tạo lối tắt'],
  ['azure', 'Tạo khoá Azure (làm một lần)'],
  ['thiet-lap', 'Dán khoá và thử micro'],
  ['them-bai', 'Thêm bài đầu tiên'],
  ['cho-be-hoc', 'Cho bé học và xem kết quả'],
  ['sao-luu', 'Sao lưu và khôi phục'],
  ['su-co', 'Khi gặp sự cố'],
] as const;

export function GuidePage() {
  return (
    <div className="guide">
      <div className="guide-top no-print">
        <div className="inner row">
          <Link to="/me">← Về chỗ của mẹ</Link>
          <span className="spacer" />
          <a href="huong-dan/huong-dan.pdf" download>Tải bản PDF</a>
          <button className="btn" onClick={() => window.print()}>In</button>
        </div>
      </div>

      <article className="page guide-body">
        <h1>Hướng dẫn dùng trang Luyện nói tiếng Anh</h1>
        <p className="lead">Trang này giúp bé 6–7 tuổi luyện nói theo video hội thoại của người bản xứ. Mẹ thêm video,
          máy tự tách từng câu, bé nghe rồi nói lại, máy chấm và tô màu từng từ. Cuối bài bé đóng vai một người
          trong video để luyện phản xạ.</p>
        <p>Mọi bài, điểm số và giọng của bé chỉ nằm trên máy này. Chỉ có tiếng nói được gửi đến dịch vụ
          Microsoft Azure để tách lời và chấm điểm.</p>

        <nav className="guide-toc card" aria-label="Mục lục">
          <b>Mục lục</b>
          <ol>{TOC.map(([id, t]) => <li key={id}><a href={`#/huong-dan`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{t}</a></li>)}</ol>
        </nav>

        <Section id="can-gi" n={1} title="Cần chuẩn bị gì">
          <ul>
            <li><b>Máy tính Windows</b> (laptop là được).</li>
            <li><b>Trình duyệt Google Chrome hoặc Microsoft Edge</b> (Edge có sẵn trong Windows). Trình duyệt khác như Cốc Cốc, Firefox chưa được thử.</li>
            <li><b>Micro</b>: micro có sẵn trong laptop dùng được. Tai nghe có micro thì bé nghe rõ hơn và máy chấm chính xác hơn vì ít tiếng ồn.</li>
            <li><b>Mạng internet</b> khi thêm bài và khi bé nói (để chấm điểm). Mất mạng giữa chừng thì bé vẫn học tiếp được, máy chấm bù khi có mạng lại.</li>
            <li><b>Video hội thoại</b> đã tải về máy thành file (mp4, webm…). Trang này không tải video từ YouTube; mẹ dùng một trang tải video bất kỳ để lưu về trước.</li>
          </ul>
        </Section>

        <Section id="mo-trang" n={2} title="Mở trang và tạo lối tắt">
          <ol>
            <li>Mở Chrome hoặc Edge, dán đường link trang (người cài đặt sẽ gửi cho mẹ).</li>
            <li>Tạo lối tắt cho bé dễ mở:
              <ul>
                <li><b>Edge</b>: bấm dấu <b>⋯</b> góc trên bên phải → <b>Apps</b> (Ứng dụng) → <b>Install this site as an app</b> (Cài đặt trang này dưới dạng ứng dụng). Trên màn hình nền sẽ có biểu tượng riêng.</li>
                <li><b>Chrome</b>: bấm dấu <b>⋮</b> → <b>Cast, save, and share</b> (Truyền, lưu và chia sẻ) → <b>Create shortcut</b> (Tạo lối tắt), tích <b>Open as window</b> (Mở dưới dạng cửa sổ).</li>
              </ul>
            </li>
            <li>Luôn mở trang bằng <b>cùng một trình duyệt</b>: dữ liệu ở Chrome không thấy được trong Edge và ngược lại.</li>
          </ol>
        </Section>

        <Section id="azure" n={3} title="Tạo khoá Azure (làm một lần)">
          <p>Khoá Azure cho phép trang dùng dịch vụ nhận giọng nói và chấm phát âm của Microsoft. Làm một lần, mất khoảng 15–20 phút.
            Trang Azure hiện tiếng Anh nên hướng dẫn ghi tên nút bằng tiếng Anh; nếu Microsoft đổi chữ, tìm nút có nghĩa tương tự.</p>
          <h3>Chuẩn bị</h3>
          <ul>
            <li>Một tài khoản Microsoft (email Outlook/Hotmail, hoặc email bất kỳ đã đăng ký tài khoản Microsoft).</li>
            <li>Số điện thoại để nhận mã xác minh.</li>
            <li>Thẻ Visa hoặc Mastercard (tín dụng hoặc ghi nợ quốc tế, không dùng thẻ trả trước). Microsoft giữ tạm khoảng 1 USD để kiểm tra rồi trả lại.</li>
          </ul>
          <h3>Bước 1: Tạo tài khoản</h3>
          <ol>
            <li>Vào <a href="https://azure.microsoft.com/free" target="_blank" rel="noreferrer">azure.microsoft.com/free</a> → bấm <b>Try Azure for free</b> (hoặc <b>Start free</b>).</li>
            <li>Đăng nhập tài khoản Microsoft (chưa có thì bấm <b>Create one!</b>).</li>
            <li>Chọn <b>Country/Region: Vietnam</b>, điền họ tên, số điện thoại → <b>Text me</b> → nhập mã SMS → <b>Verify code</b>.</li>
            <li>Nhập thông tin thẻ, tích ô đồng ý điều khoản → <b>Sign up</b>. Chờ vài phút đến khi vào được <a href="https://portal.azure.com" target="_blank" rel="noreferrer">portal.azure.com</a>.</li>
          </ol>
          <div className="tip">
            <p><b>Nếu báo "We couldn't complete your sign-up":</b> gói dùng thử chỉ dành cho người chưa từng có tài khoản Azure, và Microsoft hay từ chối mà không nói lý do.
              Kiểm tra địa chỉ thanh toán khớp với ngân hàng, thẻ đã mở thanh toán quốc tế, thử trình duyệt khác và tắt VPN.
              Vẫn lỗi thì đăng ký thẳng gói <b>Pay-as-you-go</b> (trả theo dùng) ở{' '}
              <a href="https://azure.microsoft.com/pricing/purchase-options/pay-as-you-go" target="_blank" rel="noreferrer">azure.microsoft.com/pricing/purchase-options/pay-as-you-go</a>.
              Gói này không có 200 USD dùng thử, nhưng dịch vụ Speech gói <b>Free F0</b> vẫn miễn phí: ở Bước 2 nhớ chọn <b>Free F0</b> (không chọn Standard S0), vẫn làm Bước 4, và bỏ qua Bước 5.</p>
          </div>
          <h3>Bước 2: Tạo dịch vụ Speech</h3>
          <ol>
            <li>Ở portal.azure.com, gõ <b>Speech</b> vào ô tìm kiếm trên cùng → chọn <b>Speech services</b> (biểu tượng micro). Đừng chọn "Azure AI Foundry" hay "multi-service": các loại đó không có gói miễn phí.</li>
            <li>Bấm <b>+ Create</b> và điền:
              <ul>
                <li><b>Resource group</b>: bấm <b>Create new</b>, gõ <code>luyen-noi</code>.</li>
                <li><b>Region</b>: <b>Southeast Asia</b> (gần Việt Nam).</li>
                <li><b>Name</b>: tên chưa ai dùng, chỉ chữ thường, số và gạch ngang, ví dụ <code>luyen-noi-nhaminh</code>.</li>
                <li><b>Pricing tier</b>: <b>Free F0</b>. Nếu mờ không chọn được: đổi Region sang <b>East US</b>, hoặc tài khoản đã có một dịch vụ Speech miễn phí khác (mỗi tài khoản chỉ được một).</li>
              </ul>
            </li>
            <li>Bấm <b>Review + create</b> → <b>Create</b> → chờ <b>Your deployment is complete</b> → <b>Go to resource</b>.</li>
          </ol>
          <h3>Bước 3: Lấy khoá</h3>
          <ol>
            <li>Menu trái: <b>Resource Management</b> → <b>Keys and Endpoint</b>.</li>
            <li>Bấm nút copy cạnh <b>KEY 1</b>. Ghi lại chữ ở ô <b>Location/Region</b> (ví dụ <code>southeastasia</code>).</li>
            <li>Giữ khoá như mật khẩu: không gửi vào nhóm chat. Lỡ để lộ thì bấm <b>Regenerate Key 1</b> để đổi khoá rồi dán khoá mới vào trang.</li>
          </ol>
          <h3>Bước 4: Đặt cảnh báo chi tiêu</h3>
          <ol>
            <li>Gõ <b>Cost Management</b> vào ô tìm kiếm → <b>Budgets</b> → <b>+ Add</b>.</li>
            <li>Name <code>canh-bao</code>, Reset period <b>Monthly</b>, Amount <code>2</code> (USD) → <b>Next</b>.</li>
            <li>Alert conditions: <b>Actual</b>, <b>50</b>% và thêm dòng <b>100</b>%; điền email của mẹ → <b>Create</b>.</li>
          </ol>
          <p>Đây chỉ là email báo, Azure không tự dừng dịch vụ. Với gói <b>Free F0</b> thì không bị tính tiền:
            hết lượt miễn phí trong tháng (khoảng 5 giờ âm thanh), dịch vụ tạm ngừng đến tháng sau và trang báo "Chưa chấm được, sẽ chấm sau".</p>
          <h3>Bước 5: Sau 30 ngày</h3>
          <p>(Bỏ qua nếu đã đăng ký thẳng gói Pay-as-you-go.) Microsoft yêu cầu nâng cấp tài khoản lên <b>Pay-as-you-go</b> trong 30 ngày đầu, nếu không dịch vụ sẽ bị tắt (kể cả gói miễn phí).
            Khi portal hiện dòng nhắc (hoặc vào <b>Subscriptions</b> → <b>Upgrade</b>), chọn hỗ trợ <b>Basic</b> (miễn phí) → <b>Upgrade</b>.
            Sau đó gói Free F0 vẫn miễn phí; thẻ chỉ bị trừ tiền nếu mẹ tự đổi sang gói trả phí S0.</p>
          <p className="small muted">Giá và mức miễn phí do Microsoft đặt và có thể đổi. Số liệu trên lấy khi viết hướng dẫn (tháng 12/2026).
            Xem bảng giá mới nhất ở <a href="https://azure.microsoft.com/pricing/details/speech/" target="_blank" rel="noreferrer">azure.microsoft.com/pricing/details/speech</a> và
            hướng dẫn chính thức ở <a href="https://learn.microsoft.com/azure/ai-services/speech-service/" target="_blank" rel="noreferrer">learn.microsoft.com</a>.</p>
        </Section>

        <Section id="thiet-lap" n={4} title="Dán khoá và thử micro">
          <p>Lần đầu mở trang, máy dẫn mẹ qua ba bước:</p>
          <ol>
            <li><b>Khoá Azure</b>: dán KEY 1, chọn vùng giống ô Location/Region, bấm <b>Kiểm tra khoá</b>. Thấy "Khoá dùng được. Đã lưu." là xong.</li>
            <li><b>Micro</b>: bấm <b>Nói thử</b>. Trình duyệt hỏi quyền dùng micro thì bấm <b>Allow</b> (Cho phép). Nói một câu trong 3 giây, nghe lại; nghe rõ thì bấm tiếp.</li>
            <li><b>Giữ dữ liệu</b>: bấm <b>Cho phép giữ dữ liệu</b> để trình duyệt không tự xoá bài khi máy đầy ổ.</li>
          </ol>
          <Shot name="thiet-lap-khoa.png" alt="Bước dán khoá Azure và kiểm tra khoá" />
          <p>Đổi khoá sau này: vào <b>Chỗ của mẹ → Khoá Azure</b>.</p>
        </Section>

        <Section id="them-bai" n={5} title="Thêm bài đầu tiên">
          <ol>
            <li>Vào <b>Chỗ của mẹ → Thêm bài</b>, kéo file video vào ô (hoặc bấm để chọn file).</li>
            <li>Chọn đoạn cần học: <b>Từ</b> phút nào <b>Đến</b> phút nào (tối đa 15 phút mỗi bài). Có thể tua video rồi bấm <b>Đặt tại đây</b>.</li>
            <li>Bấm <b>Bắt đầu tách lời</b> và chờ (vài chục giây đến vài phút). Đừng đóng tab trong lúc chờ.</li>
          </ol>
          <Shot name="them-bai.png" alt="Màn hình thêm bài: chọn file và chọn đoạn" />
          <p>Xong, màn hình <b>sửa bài</b> mở ra. Ở đây mẹ có thể:</p>
          <ul>
            <li>Sửa chữ của câu, đổi người nói (A/B), đặt tên vai (ví dụ Tom, Lily).</li>
            <li>Bấm <b>▶</b> để nghe thử câu; nhích thời gian bắt đầu/kết thúc nếu câu bị cắt hụt.</li>
            <li><b>Tách</b> một câu dài thành hai, <b>gộp</b> với câu trên, hoặc <b>xoá</b> câu thừa.</li>
            <li>Bật <b>Che phụ đề</b>: kéo ô che lên chỗ có chữ trong video và kéo góc để chỉnh cỡ, để bé nghe chứ không đọc.</li>
            <li>Chọn <b>Giọng chấm điểm</b>: Mỹ (mặc định) hay Anh.</li>
          </ul>
          <Shot name="sua-bai.png" alt="Màn hình sửa bài: danh sách câu và ô che phụ đề" />
          <p>Bấm <b>Lưu bài</b>. Chỉ bài đã lưu mới hiện cho bé.</p>
        </Section>

        <Section id="cho-be-hoc" n={6} title="Cho bé học và xem kết quả">
          <h3>Thư viện của bé</h3>
          <p>Trang đầu là thư viện bài. Bé bấm vào bài và chọn <b>Luyện từng câu</b> hoặc <b>Nhập vai</b>.</p>
          <Shot name="thu-vien.png" alt="Thư viện bài của bé" />
          <h3>Phần 1: Luyện từng câu</h3>
          <p>Video phát một câu rồi dừng, micro tự bật, bé nói lại rồi bấm <b>Xong ✓</b>. Máy cho sao (1–5) và tô màu từng từ:
            xanh là tốt, cam là gần đúng, đỏ là cần luyện thêm. Bé bấm vào từ để nghe người bản xứ nói từ đó.
            Có nút <b>Nghe lại</b>, <b>Nghe chậm</b> (0,75×), <b>Nói lại</b>, <b>Tiếp</b>. Bé được đi tiếp dù chưa đạt;
            hết bài có nút <b>Ôn lại câu chưa đạt</b>.</p>
          <Shot name="luyen-cau.png" alt="Phần 1: bé nói xong, có sao và từ được tô màu" />
          <h3>Phần 2: Nhập vai</h3>
          <p>Bé chọn đóng vai một người. Video phát lời người kia rồi dừng, hiện câu của bé; bé nói, bấm <b>Xong ✓</b>, xem sao rồi bấm <b>Tiếp tục ▶</b> để video nói tiếp.</p>
          <Shot name="nhap-vai.png" alt="Phần 2: đến lượt bé nói trong vai Lily" />
          <h3>Thống kê</h3>
          <p>Vào <b>Chỗ của mẹ → Thống kê</b>: độ chính xác trung bình (so với kỳ trước), số buổi và thời gian luyện, số câu đã đạt,
            biểu đồ theo ngày, bé yếu ở mặt nào, các từ bé hay nói sai (nghe giọng gốc và giọng bé), và từng bài (bấm vào để nghe lại từng lần bé nói).
            Ở đây mẹ cũng sửa hoặc xoá bài, và xoá bớt bản ghi giọng cũ cho nhẹ máy (điểm số vẫn giữ).</p>
          <Shot name="thong-ke.png" alt="Bảng thống kê cho mẹ" />
          <h3>Cách tính điểm</h3>
          <p>Mỗi lần bé nói, Azure chấm bốn mặt: <b>phát âm đúng</b>, <b>nói đủ từ</b>, <b>trôi chảy</b>, <b>ngữ điệu</b>.
            Vào <b>Chỗ của mẹ → Cách tính điểm</b> để bật/tắt từng mặt, kéo mức quan trọng và đặt <b>mốc đạt</b> (mặc định 70).
            Mặc định chỉ tính phát âm và đủ từ, vì trôi chảy và ngữ điệu thường kéo điểm của trẻ 6–7 tuổi xuống thấp.
            Đổi cách tính thì mọi điểm cũ được tính lại theo cách mới.</p>
          <Shot name="cach-tinh-diem.png" alt="Màn hình cách tính điểm" />
          <p className="tip">Máy chấm giọng trẻ em chưa hoàn hảo. Tuần đầu, mẹ nên tự nói thử vài câu (đọc đúng và cố tình đọc sai) để xem điểm ra sao, rồi chỉnh mốc đạt cho hợp với bé.</p>
        </Section>

        <Section id="sao-luu" n={7} title="Sao lưu và khôi phục">
          <p>Mọi thứ chỉ nằm trong trình duyệt trên máy này. Máy hỏng, cài lại Windows hoặc xoá dữ liệu trình duyệt là mất hết.
            Trang sẽ nhắc khi quá 7 ngày chưa sao lưu.</p>
          <ul>
            <li><b>Bản đầy đủ</b>: có video và giọng bé, file lớn; khôi phục xong học được ngay.</li>
            <li><b>Bản gọn</b>: chỉ bài, câu và điểm; file nhỏ; khôi phục xong phải mở từng bài và chọn lại file video.</li>
            <li>Cất file sao lưu ở chỗ khác máy (USB, Google Drive, email).</li>
            <li>Khôi phục: <b>Gộp</b> để thêm cái chưa có; <b>Thay thế</b> khi chuyển sang máy mới (xoá dữ liệu đang có rồi nạp từ file).</li>
          </ul>
          <Shot name="sao-luu.png" alt="Màn hình sao lưu và khôi phục" />
          <p className="warn"><b>Quan trọng:</b> đừng dùng "Xoá dữ liệu duyệt web" (Ctrl+Shift+Delete) với mục "Cookie và dữ liệu trang web". Làm vậy sẽ xoá hết bài và kết quả của bé.</p>
        </Section>

        <Section id="su-co" n={8} title="Khi gặp sự cố">
          <table className="data-table guide-table">
            <thead><tr><th>Hiện tượng</th><th>Cách xử lý</th></tr></thead>
            <tbody>
              <tr><td>Bé nói mà máy báo "Micro chưa bật" hoặc không nghe gì</td><td>Bấm biểu tượng ổ khoá cạnh địa chỉ trang → <b>Microphone</b> → <b>Allow</b>, rồi tải lại trang. Kiểm tra micro có bị tắt tiếng (phím F4/F5 có hình micro trên một số laptop), hoặc cắm lại tai nghe. Trong Windows: Settings → Privacy &amp; security → Microphone → bật cho trình duyệt.</td></tr>
              <tr><td>Đăng ký Azure báo "We couldn't complete your sign-up"</td><td>Đăng ký thẳng gói Pay-as-you-go (xem mục 3), rồi tạo dịch vụ Speech gói <b>Free F0</b>: vẫn miễn phí.</td></tr>
              <tr><td>"Khoá Azure không đúng"</td><td>Vào Chỗ của mẹ → Khoá Azure, dán lại KEY 1 và chọn đúng vùng như ô Location/Region trong Azure.</td></tr>
              <tr><td>Bé thấy "Chưa chấm được, sẽ chấm sau"</td><td>Do mất mạng hoặc hết lượt miễn phí tháng này. Bé vẫn học tiếp được; máy tự chấm lại khi có mạng. Hết lượt miễn phí thì chờ sang tháng, hoặc đổi dịch vụ sang gói S0 (trả theo dùng).</td></tr>
              <tr><td>Không mở được file video</td><td>Dùng file .mp4 (H.264) nếu được. File quá 1 GB thì cắt ngắn hoặc tải lại với chất lượng thấp hơn (720p là đủ).</td></tr>
              <tr><td>Tách lời báo lỗi hoặc không ra câu nào</td><td>Kiểm tra đoạn đã chọn có người nói tiếng Anh; thử chọn đoạn ngắn hơn; kiểm tra mạng và khoá Azure.</td></tr>
              <tr><td>"Trình duyệt hết chỗ lưu"</td><td>Xoá bài cũ không dùng nữa hoặc xoá bản ghi giọng cũ ở trang Thống kê; giải phóng ổ C của máy.</td></tr>
              <tr><td>Bài biến mất khỏi thư viện của bé</td><td>Bài chưa bấm "Lưu bài", hoặc thiếu video (sau khi khôi phục bản gọn). Mở bài trong Thống kê → Sửa để lưu hoặc chọn lại file video.</td></tr>
              <tr><td>Mở trang thấy trống trơn, mất hết bài</td><td>Kiểm tra đang dùng đúng trình duyệt (Chrome hay Edge) như mọi khi. Nếu vẫn mất: vào Sao lưu → Khôi phục từ file sao lưu gần nhất.</td></tr>
            </tbody>
          </table>
        </Section>
      </article>
    </div>
  );
}
