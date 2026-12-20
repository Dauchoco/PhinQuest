import { useEffect, useState } from 'react';
import { getSettings, saveSettings } from '../../db/db';
import { getSpeechService, SpeechError, speechErrorMessage } from '../../azure/speechService';
import { Banner } from '../common/Banner';

/** Vùng Azure cho dịch vụ Speech. Danh sách kiểm tra lại ở Task 1. */
export const REGIONS: { id: string; label: string }[] = [
  { id: 'southeastasia', label: 'Southeast Asia (Singapore) — khuyên dùng' },
  { id: 'eastasia', label: 'East Asia (Hồng Kông)' },
  { id: 'japaneast', label: 'Japan East' },
  { id: 'australiaeast', label: 'Australia East' },
  { id: 'centralindia', label: 'Central India' },
  { id: 'eastus', label: 'East US' },
  { id: 'westus2', label: 'West US 2' },
  { id: 'westeurope', label: 'West Europe' },
  { id: 'northeurope', label: 'North Europe' },
];

export function KeyForm({ onSaved }: { onSaved: () => void }) {
  const [key, setKey] = useState('');
  const [region, setRegion] = useState(REGIONS[0].id);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void getSettings().then((s) => {
      if (s.azureKey) setKey(s.azureKey);
      if (s.azureRegion) setRegion(s.azureRegion);
    });
  }, []);

  async function check() {
    setBusy(true);
    setMsg(null);
    try {
      await getSpeechService('azure').checkKey(key.trim(), region);
      await saveSettings({ azureKey: key.trim(), azureRegion: region });
      setMsg({ kind: 'ok', text: 'Khoá dùng được. Đã lưu.' });
      onSaved();
    } catch (e) {
      const err = e instanceof SpeechError ? e : new SpeechError('unknown', String(e));
      setMsg({ kind: 'error', text: speechErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="azure-key">Khoá Azure (KEY 1)</label>
        <div className="row">
          <input id="azure-key" style={{ flex: 1 }} type={show ? 'text' : 'password'} value={key}
            autoComplete="off" spellCheck={false} onChange={(e) => setKey(e.target.value)} />
          <button type="button" className="btn" onClick={() => setShow(!show)}>{show ? 'Ẩn' : 'Hiện'}</button>
        </div>
      </div>
      <div className="field">
        <label htmlFor="azure-region">Vùng (Location/Region)</label>
        <select id="azure-region" value={region} onChange={(e) => setRegion(e.target.value)}>
          {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        <span className="muted small">Chọn đúng vùng hiện ở trang "Keys and Endpoint" của Azure.</span>
      </div>
      <div className="row">
        <button className="btn btn-primary" disabled={busy || !key.trim()} onClick={check}>
          {busy ? 'Đang kiểm tra…' : 'Kiểm tra khoá'}
        </button>
        <a href="#/huong-dan" target="_blank" rel="noreferrer">Chưa có khoá? Xem hướng dẫn tạo khoá</a>
      </div>
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
    </div>
  );
}
