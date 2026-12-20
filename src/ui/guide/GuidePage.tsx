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
  ['thiet-lap', 'Thiết lập lần đầu: tải bộ nghe giọng nói'],
  ['them-bai', 'Thêm bài đầu tiên'],
  ['cho-be-hoc', 'Cho bé học và xem kết quả'],
  ['sao-luu', 'Sao lưu và khôi phục'],
  ['su-co', 'Khi gặp sự cố'],
  ['azure', 'Phụ lục: chấm bằng Azure (không bắt buộc)'],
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
        <p>Mọi bài, điểm số và giọng của bé chỉ nằm trên máy này. Máy tự nghe và chấm ngay trong trình duyệt, miễn phí,
          không cần tài khoản nào; tiếng của bé không bị gửi đi đâu (trừ khi mẹ tự bật chấm bằng Azure ở phụ lục).</p>

        <nav className="guide-toc card" aria-label="Mục lục">
          <b>Mục lục</b>
          <ol>{TOC.map(([id, t]) => <li key={id}><a href={`#/huong-dan`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{t}</a></li>)}</ol>
        </nav>

        <Section id="can-gi" n={1} title="Cần chuẩn bị gì">
          <ul>
            <li><b>Máy tính Windows</b> (laptop là được).</li>
            <li><b>Trình duyệt Google Chrome hoặc Microsoft Edge</b> (Edge có sẵn trong Windows). Trình duyệt khác như Cốc Cốc, Firefox chưa được thử.</li>
            <li><b>Micro</b>: micro có sẵn trong laptop dùng được. Tai nghe có micro thì bé nghe rõ hơn và máy chấm chính xác hơn vì ít tiếng ồn.</li>
            <li><b>Mạng internet</b> để mở trang; lần đầu còn phải tải bộ nghe giọng nói (khoảng 80 MB). Tách lời và chấm điểm chạy ngay trên máy, tiếng của bé không gửi đi đâu.</li>
            <li><b>Máy không quá yếu</b>: laptop mua trong khoảng 6–7 năm gần đây, RAM từ 4 GB là chạy được. Máy yếu vẫn chạy, chỉ chậm hơn.</li>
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

        <Section id="thiet-lap" n={3} title="Thiết lập lần đầu: tải bộ nghe giọng nói">
          <p>Lần đầu mở trang, máy dẫn mẹ qua ba bước:</p>
          <ol>
            <li><b>Tải bộ nghe giọng nói</b>: bấm nút <b>Tải bộ nghe giọng nói</b> và chờ thanh tiến độ chạy đến 100% (khoảng 80 MB, mạng nhanh mất 1–2 phút).
              Đây là bộ phận giúp máy tách lời từ video và chấm phát âm của bé. Tải một lần, trình duyệt giữ lại; các lần sau (kể cả tắt máy rồi mở lại) không cần tải nữa. Chỉ phải tải lại nếu xoá dữ liệu duyệt web, dùng tab ẩn danh, hoặc mở bằng trình duyệt/máy khác.</li>
            <li><b>Micro</b>: bấm <b>Nói thử</b>. Trình duyệt hỏi quyền dùng micro thì bấm <b>Allow</b> (Cho phép). Nói một câu trong 3 giây, nghe lại; nghe rõ thì bấm tiếp.</li>
            <li><b>Giữ dữ liệu</b>: bấm <b>Cho phép giữ dữ liệu</b> để trình duyệt không tự xoá bài (và bộ nghe giọng nói) khi máy đầy ổ.</li>
          </ol>
          <Shot name="thiet-lap-tai.png" alt="Bước tải bộ nghe giọng nói đã xong" />
          <p>Không cần tạo tài khoản hay khoá gì cả. Nếu sau này mẹ muốn chấm kỹ hơn (có thêm điểm ngữ điệu) thì xem phụ lục ở cuối.</p>
        </Section>

        <Section id="them-bai" n={4} title="Thêm bài đầu tiên">
          <ol>
            <li>Vào <b>Chỗ của mẹ → Thêm bài</b>, kéo file video vào ô (hoặc bấm để chọn file).</li>
            <li>Dưới video có <b>thanh cắt</b>. Không cắt gì thì cả video thành một bài.
              Muốn tách thành nhiều bài (mỗi chủ đề một bài) hoặc bỏ phần mở đầu/kết thúc: đưa chuột lên thanh đến chỗ cần cắt rồi nhấn phím <b>S</b>
              (hoặc phát video đến đó rồi bấm <b>✂ Cắt tại đây</b>). Kéo vạch để chỉnh; bấm vạch rồi nhấn <b>Delete</b> (hoặc bấm dấu ×) để xoá vạch.
              Phím ← → lùi/tiến 1 giây, phím cách để phát/dừng. Lỡ tay thì nhấn <b>Ctrl+Z</b> (hoặc bấm <b>↶ Hoàn tác</b>) để quay lại bước vừa làm,
              <b>Ctrl+Y</b> (hoặc <b>↷ Làm lại</b>) để làm lại.</li>
            <li>Bên dưới thanh là danh sách các đoạn: đặt tên cho từng đoạn (tên bài), bấm <b>▶ Nghe thử</b> để nghe lại,
              đánh dấu <b>Bỏ đoạn này</b> cho phần không cần học. Mỗi đoạn dài tối đa 15 phút.</li>
            <li>Bấm <b>Tạo bài</b> (hoặc <b>Tạo 3 bài</b>…) và chờ chữ "Máy đang nghe video…" chạy xong cho từng đoạn. Thường mất khoảng bằng độ dài đoạn (đoạn 5 phút ≈ vài phút), máy yếu lâu hơn. Đừng đóng tab trong lúc chờ.</li>
          </ol>
          <Shot name="them-bai.png" alt="Màn hình thêm bài: thanh cắt và danh sách đoạn" />
          <p>Tạo nhiều bài một lần thì xong sẽ hiện danh sách các bài vừa tạo; mẹ bấm <b>Mở để kiểm tra</b> từng bài.
            Video chỉ lưu một lần cho tất cả các bài. Tạo một bài thì màn hình <b>sửa bài</b> mở ra ngay. Ở màn hình sửa bài mẹ có thể:</p>
          <ul>
            <li>Sửa chữ của câu, đổi người nói (A/B), đặt tên vai (ví dụ Tom, Lily). Máy đoán ai nói câu nào dựa vào giọng cao hay trầm;
              hai giọng gần giống nhau (ví dụ hai bạn nữ) có thể đoán nhầm, mẹ xem lại cột A/B trước khi lưu.</li>
            <li>Bấm <b>▶</b> để nghe thử câu; nhích thời gian bắt đầu/kết thúc nếu câu bị cắt hụt.</li>
            <li><b>Tách</b> một câu dài thành hai, <b>gộp</b> với câu trên, hoặc <b>xoá</b> câu thừa.</li>
            <li>Bật <b>Che phụ đề</b>: kéo ô che lên chỗ có chữ trong video và kéo góc để chỉnh cỡ, để bé nghe chứ không đọc.</li>
            <li>Chọn <b>Giọng chấm điểm</b>: Mỹ (mặc định) hay Anh.</li>
            <li>Lỡ xoá hay gộp nhầm: nhấn <b>Ctrl+Z</b> (hoặc bấm <b>↶ Hoàn tác</b>) để quay lại từng bước, <b>Ctrl+Y</b> để làm lại.
              Đang gõ trong một ô chữ thì Ctrl+Z chỉ sửa chữ trong ô đó; bấm ra ngoài ô rồi nhấn để quay lại cả bước.
              Thay file video và bấm Lưu bài thì không hoàn tác được.</li>
          </ul>
          <Shot name="sua-bai.png" alt="Màn hình sửa bài: danh sách câu và ô che phụ đề" />
          <p>Bấm <b>Lưu bài</b>. Chỉ bài đã lưu mới hiện cho bé.</p>
        </Section>

        <Section id="cho-be-hoc" n={5} title="Cho bé học và xem kết quả">
          <h3>Thư viện của bé</h3>
          <p>Trang đầu là thư viện bài. Bé bấm vào bài và chọn <b>Luyện từng câu</b> hoặc <b>Nhập vai</b>.</p>
          <Shot name="thu-vien.png" alt="Thư viện bài của bé" />
          <h3>Phần 1: Luyện từng câu</h3>
          <p>Video phát một câu rồi dừng, micro tự bật, bé nói lại rồi bấm <b>Xong ✓</b>. Máy cho sao (1–5) và tô màu từng từ:
            xanh là tốt, cam là gần đúng, đỏ là cần luyện thêm. Bé bấm vào từ để nghe người bản xứ nói từ đó.
            Có nút <b>Nghe lại</b>, <b>Nghe chậm</b> (0,75×), <b>👂 Nghe con nói</b> (nghe lại giọng bé vừa đọc để so với giọng mẫu; có cả ở Phần 2),
            <b>Nói lại</b>, <b>Tiếp</b>. Bé được đi tiếp dù chưa đạt;
            hết bài có nút <b>Ôn lại câu chưa đạt</b>.</p>
          <Shot name="luyen-cau.png" alt="Phần 1: bé nói xong, có sao và từ được tô màu" />
          <h3>Phần 2: Nhập vai</h3>
          <p>Bé chọn đóng vai một người. Video phát lời người kia rồi dừng, hiện câu của bé; bé nói, bấm <b>Xong ✓</b>, xem sao rồi bấm <b>Tiếp tục ▶</b> để video nói tiếp.</p>
          <Shot name="nhap-vai.png" alt="Phần 2: đến lượt bé nói trong vai Lily" />
          <h3>Thống kê</h3>
          <p>Vào <b>Chỗ của mẹ → Thống kê</b>: độ chính xác trung bình (so với kỳ trước), số buổi và thời gian luyện, số câu đã đạt,
            biểu đồ theo ngày, bé yếu ở mặt nào, các từ bé hay nói sai (nghe giọng gốc và giọng bé), và từng bài (bấm vào để nghe lại từng lần bé nói).
            Thẻ <b>Tóm tắt</b> ở trên cùng cho biết nhanh con luyện mấy buổi, nói bao nhiêu lượt, câu nào khó nhất (bấm nghe giọng mẫu và giọng con), từ nào hay sai.
            Ở đây mẹ cũng sửa hoặc xoá bài, và xoá bớt bản ghi giọng cũ cho nhẹ máy (điểm số vẫn giữ).</p>
          <Shot name="thong-ke.png" alt="Bảng thống kê cho mẹ" />
          <h3>Cách tính điểm</h3>
          <p>Mỗi lần bé nói, máy chấm các mặt: <b>phát âm đúng</b>, <b>nói đủ từ</b>, <b>trôi chảy</b> (chấm trên máy chỉ ước tính theo chỗ bé ngừng lâu)
            và <b>ngữ điệu</b> (chỉ có khi chấm bằng Azure).
            Vào <b>Chỗ của mẹ → Cách tính điểm</b> để bật/tắt từng mặt, kéo mức quan trọng và đặt <b>mốc đạt</b> (mặc định 70; mức <b>Dễ (bé mới tập)</b> là 55).
            Đạt mốc là được ít nhất 4 sao.
            Mặc định chỉ tính phát âm và đủ từ, vì trôi chảy và ngữ điệu thường kéo điểm của trẻ 6–7 tuổi xuống thấp.
            Đổi cách tính thì mọi điểm cũ được tính lại theo cách mới.</p>
          <Shot name="cach-tinh-diem.png" alt="Màn hình cách tính điểm" />
          <p className="tip">Máy chấm giọng trẻ em chưa hoàn hảo, nhất là khi chấm ngay trên máy: máy so tiếng bé với câu mẫu, từ nào nghe khác hẳn thì bị đỏ. Tuần đầu, cho con nói vài bài, rồi vào <b>Cách tính điểm</b> xem mục <b>Điểm thật của con</b> (10 lượt gần nhất): kéo mốc đạt và xem con đạt bao nhiêu lượt. Con nói đúng mà hay bị chấm thấp thì chọn mức <b>Dễ</b>.</p>
        </Section>

        <Section id="sao-luu" n={6} title="Sao lưu và khôi phục">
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

        <Section id="su-co" n={7} title="Khi gặp sự cố">
          <table className="data-table guide-table">
            <thead><tr><th>Hiện tượng</th><th>Cách xử lý</th></tr></thead>
            <tbody>
              <tr><td>Bé nói mà máy báo "Micro chưa bật" hoặc không nghe gì</td><td>Bấm biểu tượng ổ khoá cạnh địa chỉ trang → <b>Microphone</b> → <b>Allow</b>, rồi tải lại trang. Kiểm tra micro có bị tắt tiếng (phím F4/F5 có hình micro trên một số laptop), hoặc cắm lại tai nghe. Trong Windows: Settings → Privacy &amp; security → Microphone → bật cho trình duyệt.</td></tr>
              <tr><td>"Chưa tải được bộ nghe giọng nói"</td><td>Kiểm tra mạng internet rồi bấm <b>Thử lại</b>. Mạng chậm thì cứ để trang mở chờ. Mạng công ty/trường học đôi khi chặn trang tải (huggingface.co): thử mạng ở nhà hoặc phát từ điện thoại.</td></tr>
              <tr><td>Tách lời hoặc chấm điểm rất chậm, máy nóng</td><td>Đóng bớt tab và chương trình khác, cắm sạc cho laptop. Chọn đoạn video ngắn hơn (3–5 phút mỗi bài). Lần đầu mở trang trong ngày, câu chấm đầu tiên chậm hơn vài giây vì máy phải nạp bộ nghe.</td></tr>
              <tr><td>Máy chia sai người nói A/B</td><td>Trong màn hình sửa bài, bấm đổi A/B cho từng câu rồi <b>Lưu bài</b>.</td></tr>
              <tr><td>Bé thấy "Chưa chấm được, sẽ chấm sau"</td><td>Bộ chấm gặp lỗi (hoặc mất mạng khi đang dùng Azure). Bé vẫn học tiếp được; máy tự chấm lại khi mở trang hoặc có mạng lại. Lặp lại nhiều lần thì tải lại trang.</td></tr>
              <tr><td>Không mở được file video</td><td>Dùng file .mp4 (H.264) nếu được. File quá 1 GB thì cắt ngắn hoặc tải lại với chất lượng thấp hơn (720p là đủ).</td></tr>
              <tr><td>Tách lời báo lỗi hoặc không ra câu nào</td><td>Kiểm tra đoạn đã chọn có người nói tiếng Anh và tiếng nói rõ (không lẫn nhạc to); thử chọn đoạn ngắn hơn rồi làm lại.</td></tr>
              <tr><td>"Trình duyệt hết chỗ lưu"</td><td>Xoá bài cũ không dùng nữa hoặc xoá bản ghi giọng cũ ở trang Thống kê; giải phóng ổ C của máy.</td></tr>
              <tr><td>Dùng Azure: "Khoá Azure không đúng" hoặc hết lượt miễn phí</td><td>Vào Chỗ của mẹ → Azure (tuỳ chọn), dán lại KEY 1 và chọn đúng vùng; hoặc bỏ tích <b>Chấm bằng Azure</b> để quay về chấm trên máy.</td></tr>
              <tr><td>Bài biến mất khỏi thư viện của bé</td><td>Bài chưa bấm "Lưu bài", hoặc thiếu video (sau khi khôi phục bản gọn). Mở bài trong Thống kê → Sửa để lưu hoặc chọn lại file video.</td></tr>
              <tr><td>Mở trang thấy trống trơn, mất hết bài</td><td>Kiểm tra đang dùng đúng trình duyệt (Chrome hay Edge) như mọi khi. Nếu vẫn mất: vào Sao lưu → Khôi phục từ file sao lưu gần nhất.</td></tr>
            </tbody>
          </table>
        </Section>
        <Section id="azure" n={8} title="Phụ lục: chấm bằng Azure (không bắt buộc)">
          <p>Phần này <b>không bắt buộc</b>: trang đã tự nghe và chấm trên máy. Dịch vụ Microsoft Azure chấm phát âm kỹ hơn và có thêm điểm ngữ điệu,
            nhưng cần tài khoản Azure, cần mạng mỗi lần bé nói, và tiếng bé được gửi đến Microsoft. Nếu Azure không cho đăng ký thì cứ dùng chấm trên máy.</p>
          <p>Tạo khoá làm một lần, mất khoảng 15–20 phút.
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
            hết lượt miễn phí trong tháng (khoảng 5 giờ âm thanh), dịch vụ tạm ngừng đến tháng sau và bé thấy "Chưa chấm được, sẽ chấm sau".</p>
          <h3>Bước 5: Sau 30 ngày</h3>
          <p>(Bỏ qua nếu đã đăng ký thẳng gói Pay-as-you-go.) Microsoft yêu cầu nâng cấp tài khoản lên <b>Pay-as-you-go</b> trong 30 ngày đầu, nếu không dịch vụ sẽ bị tắt (kể cả gói miễn phí).
            Khi portal hiện dòng nhắc (hoặc vào <b>Subscriptions</b> → <b>Upgrade</b>), chọn hỗ trợ <b>Basic</b> (miễn phí) → <b>Upgrade</b>.
            Sau đó gói Free F0 vẫn miễn phí; thẻ chỉ bị trừ tiền nếu mẹ tự đổi sang gói trả phí S0.</p>
          <h3>Bước 6: Bật chấm bằng Azure trong trang</h3>
          <ol>
            <li>Vào <b>Chỗ của mẹ → Azure (tuỳ chọn)</b>, dán KEY 1, chọn vùng giống ô Location/Region, bấm <b>Kiểm tra khoá</b>. Thấy "Khoá dùng được. Đã lưu." là được.</li>
            <li>Tích ô <b>Chấm bằng Azure</b>. Muốn quay lại chấm trên máy thì bỏ tích.</li>
            <li>Muốn tính cả ngữ điệu: vào <b>Cách tính điểm</b>, bật <b>Ngữ điệu</b>.</li>
          </ol>
          <p className="small muted">Giá và mức miễn phí do Microsoft đặt và có thể đổi. Số liệu trên lấy khi viết hướng dẫn (tháng 12/2026).
            Xem bảng giá mới nhất ở <a href="https://azure.microsoft.com/pricing/details/speech/" target="_blank" rel="noreferrer">azure.microsoft.com/pricing/details/speech</a> và
            hướng dẫn chính thức ở <a href="https://learn.microsoft.com/azure/ai-services/speech-service/" target="_blank" rel="noreferrer">learn.microsoft.com</a>.</p>
        </Section>
      </article>
    </div>
  );
}
