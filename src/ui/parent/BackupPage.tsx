import { useState } from 'react';
import { BackupError, exportBackup, importBackup, type BackupKind } from '../../db/backup';
import { Banner } from '../common/Banner';
import { useSettings } from '../settingsContext';

type Msg = { kind: 'ok' | 'error' | 'info'; text: string } | null;

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function BackupPage() {
  const { settings, reload } = useSettings();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');

  const doExport = async (kind: BackupKind) => {
    setBusy(kind === 'full' ? 'Đang gói bản sao lưu đầy đủ (có video, có thể mất một lúc)…' : 'Đang gói bản sao lưu gọn…');
    setMsg(null);
    try {
      const { blob, fileName } = await exportBackup(kind);
      download(blob, fileName);
      await reload();
      setMsg({ kind: 'ok', text: `Đã tạo file "${fileName}" (${(blob.size / 1e6).toFixed(1)} MB). Hãy cất file này vào USB, Google Drive hoặc gửi qua email cho chắc.` });
    } catch {
      setMsg({ kind: 'error', text: 'Không tạo được bản sao lưu. Máy có thể không đủ bộ nhớ: thử bản "Gọn", hoặc đóng bớt tab rồi thử lại.' });
    } finally {
      setBusy(null);
    }
  };

  const doImport = async () => {
    if (!file) return;
    if (mode === 'replace' && !window.confirm('Khôi phục kiểu "Thay thế" sẽ XOÁ toàn bộ bài, kết quả và bản ghi đang có trên máy này rồi nạp lại từ file. Tiếp tục?')) return;
    setBusy('Đang khôi phục…');
    setMsg(null);
    try {
      const r = await importBackup(file, mode);
      await reload();
      setMsg({ kind: 'ok', text: `Đã khôi phục ${r.lessons} bài và ${r.attempts} lượt nói.` +
        (r.missingVideos ? ` Có ${r.missingVideos} bài chưa có video (bản sao lưu gọn): bé chưa thấy các bài này cho đến khi mẹ mở bài trong "Thống kê → Sửa" và chọn lại file video.` : '') });
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof BackupError ? e.message : 'Không khôi phục được. Dữ liệu trên máy vẫn giữ nguyên. Hãy thử lại, hoặc chọn file sao lưu khác.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="stack">
      <h1>Sao lưu và khôi phục</h1>
      <div className="card stack">
        <p>Mọi bài, kết quả và giọng của bé chỉ nằm trong trình duyệt trên máy này. Nếu máy hỏng, cài lại Windows,
          hoặc lỡ xoá dữ liệu trình duyệt thì sẽ mất hết. Mẹ nên sao lưu mỗi tuần một lần.</p>
        <Banner kind="warn">Đừng dùng "Xoá dữ liệu duyệt web" (Ctrl+Shift+Delete) với mục "Cookie và dữ liệu trang web" cho trang này: làm vậy sẽ xoá hết bài của bé.</Banner>
        <p className="small muted">Lần sao lưu gần nhất: {settings?.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString('vi-VN') : 'chưa sao lưu lần nào'}.
          Khoá Azure không bao giờ nằm trong file sao lưu.</p>
      </div>

      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
      {busy && <Banner kind="info">{busy}</Banner>}

      <div className="card stack">
        <h2>Tạo bản sao lưu</h2>
        <div className="backup-choices">
          <div className="backup-choice">
            <h3>Đầy đủ</h3>
            <p className="small">Có cả video và giọng của bé. File lớn (vài trăm MB), khôi phục xong là học được ngay.</p>
            <button className="btn btn-primary" disabled={!!busy} onClick={() => void doExport('full')}>Tải bản đầy đủ</button>
          </div>
          <div className="backup-choice">
            <h3>Gọn</h3>
            <p className="small">Chỉ có bài, câu và điểm số (không video, không giọng bé). File nhỏ. Khi khôi phục cần chọn lại file video cho từng bài.</p>
            <button className="btn" disabled={!!busy} onClick={() => void doExport('compact')}>Tải bản gọn</button>
          </div>
        </div>
      </div>

      <div className="card stack">
        <h2>Khôi phục từ file</h2>
        <label className="field">
          <span>Chọn file sao lưu (.zip)</span>
          <input type="file" accept=".zip,application/zip" data-testid="backup-file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <fieldset className="stack plain-fieldset">
          <legend>Cách khôi phục</legend>
          <label className="row gap"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
            <span><b>Gộp</b>: thêm những bài và kết quả chưa có, giữ nguyên dữ liệu đang có.</span></label>
          <label className="row gap"><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
            <span><b>Thay thế</b>: xoá dữ liệu đang có trên máy này rồi nạp lại từ file (dùng khi chuyển sang máy mới).</span></label>
        </fieldset>
        <div><button className="btn btn-primary" disabled={!file || !!busy} onClick={() => void doImport()}>Khôi phục</button></div>
      </div>
    </div>
  );
}
