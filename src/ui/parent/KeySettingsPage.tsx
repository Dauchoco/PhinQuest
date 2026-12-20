import { KeyForm } from '../setup/KeyForm';
import { useSettings } from '../settingsContext';

export function KeySettingsPage() {
  const { settings, update, reload } = useSettings();
  const hasKey = !!settings?.azureKey;
  const useAzure = hasKey && settings?.engine === 'azure';
  return (
    <div className="card stack">
      <h1>Azure (không bắt buộc)</h1>
      <p>Bình thường máy tự nghe và chấm ngay trên trình duyệt, miễn phí. Nếu mẹ có khoá Azure Speech thì có thể
        chuyển sang chấm bằng Azure: chấm kỹ hơn và có thêm điểm ngữ điệu, nhưng cần mạng và gửi tiếng nói lên Azure.</p>
      <label className="row gap">
        <input type="checkbox" checked={useAzure} disabled={!hasKey}
          onChange={(e) => void update({ engine: e.target.checked ? 'azure' : 'local' })} />
        <span><b>Chấm bằng Azure</b>{!hasKey && <span className="muted small"> — cần lưu khoá dùng được ở dưới trước</span>}</span>
      </label>
      <p className="muted small">{useAzure ? 'Đang chấm bằng Azure.' : 'Đang chấm ngay trên máy.'}</p>
      <h2>Khoá Azure</h2>
      <KeyForm onSaved={() => void reload()} />
    </div>
  );
}
