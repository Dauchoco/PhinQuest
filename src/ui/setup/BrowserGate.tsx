import { useState, type ReactNode } from 'react';

/** Chỉ Chrome và Edge trên máy tính. */
export function isSupportedBrowser(ua: string): boolean {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return false;
  if (/OPR\/|Opera|SamsungBrowser|YaBrowser|Firefox|FxiOS|Vivaldi/i.test(ua)) return false;
  if (/Edg\//.test(ua)) return true;
  return /Chrome\/\d+/.test(ua);
}

function hasFeatures(): boolean {
  return typeof indexedDB !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
    && typeof AudioContext !== 'undefined' && typeof MediaRecorder !== 'undefined';
}

export function BrowserGate({ children }: { children: ReactNode }) {
  const [ignore, setIgnore] = useState(false);
  const ok = isSupportedBrowser(navigator.userAgent) && hasFeatures();
  if (ok || ignore) return <>{children}</>;
  return (
    <div className="page">
      <div className="card stack">
        <h1>Nên mở trang này bằng Chrome hoặc Edge</h1>
        <p>Trang luyện nói cần micro và chỗ lưu dữ liệu mà chỉ Google Chrome hoặc Microsoft Edge trên máy tính làm tốt.
          Hãy mở lại đường link này bằng Chrome hoặc Edge.</p>
        <p className="muted small">Trang không dùng được trên điện thoại.</p>
        <button className="btn" onClick={() => setIgnore(true)}>Vẫn dùng thử</button>
      </div>
    </div>
  );
}
