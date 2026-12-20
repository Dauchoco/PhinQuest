import { useEffect, useState } from 'react';
import type { Attempt, Component, ScoreFormula } from '../../db/schema';
import { listAttempts } from '../../db/db';
import { PRESETS, computeScore, isPassed } from '../../scoring/formula';
import { useSettings } from '../settingsContext';

export const COMPONENT_LABELS: Record<Component, { name: string; hint: string }> = {
  accuracy: { name: 'Phát âm đúng', hint: 'đọc đúng từng âm' },
  completeness: { name: 'Nói đủ từ', hint: 'không bỏ sót từ nào' },
  fluency: { name: 'Trôi chảy', hint: 'không ngắc ngứ, ngắt nghỉ tự nhiên' },
  prosody: { name: 'Ngữ điệu', hint: 'lên xuống giọng, nhấn nhá' },
};
const ORDER: Component[] = ['accuracy', 'completeness', 'fluency', 'prosody'];

const same = (a: ScoreFormula, b: ScoreFormula) => JSON.stringify(a) === JSON.stringify(b);
const clone = (f: ScoreFormula): ScoreFormula => ({ enabled: { ...f.enabled }, weights: { ...f.weights }, passThreshold: f.passThreshold });

export function ScoringSettingsPage() {
  const { settings, update } = useSettings();
  const local = !settings || settings.engine !== 'azure' || !settings.azureKey;
  const [draft, setDraft] = useState<ScoreFormula | null>(null);
  const [thresholdText, setThresholdText] = useState('');
  const [recent, setRecent] = useState<Attempt[] | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings && !draft) { setDraft(clone(settings.formula)); setThresholdText(String(settings.formula.passThreshold)); }
  }, [settings, draft]);
  useEffect(() => {
    void listAttempts({ status: 'scored' }).then((list) => setRecent(list.filter((a) => a.components).slice(-10)));
  }, []);

  if (!draft) return null;

  const change = (f: ScoreFormula) => { setDraft(f); setSaved(false); };
  const setPreset = (f: ScoreFormula) => { change(clone(f)); setThresholdText(String(f.passThreshold)); };
  const toggle = (c: Component) => {
    const f = clone(draft);
    f.enabled[c] = !f.enabled[c];
    if (f.enabled[c] && f.weights[c] === 0) f.weights[c] = 20;
    change(f);
  };
  const weight = (c: Component, v: number) => { const f = clone(draft); f.weights[c] = v; change(f); };
  const threshold = (text: string) => {
    setThresholdText(text);
    const v = Number(text);
    if (text.trim() !== '' && Number.isFinite(v)) change({ ...clone(draft), passThreshold: Math.max(0, Math.min(100, Math.round(v))) });
  };
  const noneOn = ORDER.every((c) => !draft.enabled[c] || draft.weights[c] <= 0);
  const presetValue = same(draft, PRESETS.easy) ? 'easy' : same(draft, PRESETS.beginner) ? 'beginner'
    : same(draft, PRESETS.advanced) ? 'advanced' : 'custom';
  const scores = (recent ?? []).map((a) => computeScore(a.components!, draft));
  const passedCount = scores.filter((v) => isPassed(v, draft)).length;

  return (
    <div className="stack">
      <h1>Cách tính độ chính xác</h1>
      <p className="muted">Mỗi lần bé nói, máy chấm từng mặt. Mẹ chọn mặt nào được tính và mặt nào quan trọng hơn.
        Đổi cách tính thì mọi điểm cũ, sao và biểu đồ được tính lại theo cách mới.</p>

      <div className="card stack">
        <label className="row gap">
          <span>Chọn nhanh</span>
          <select value={presetValue} onChange={(e) => {
            if (e.target.value === 'easy') setPreset(PRESETS.easy);
            if (e.target.value === 'beginner') setPreset(PRESETS.beginner);
            if (e.target.value === 'advanced') setPreset(PRESETS.advanced);
          }}>
            <option value="easy">Dễ (bé mới tập)</option>
            <option value="beginner">Mới bắt đầu (phát âm + đủ từ)</option>
            <option value="advanced">Nâng cao (cả bốn)</option>
            {presetValue === 'custom' && <option value="custom">Tự chỉnh</option>}
          </select>
        </label>

        {ORDER.map((c) => (
          <div key={c} className="formula-row">
            <label className="row gap" style={{ flexWrap: 'nowrap' }}>
              <input type="checkbox" checked={draft.enabled[c] && !(local && c === 'prosody')}
                disabled={local && c === 'prosody'} onChange={() => toggle(c)} />
              <span><b>{COMPONENT_LABELS[c].name}</b> <span className="muted small">— {COMPONENT_LABELS[c].hint}
                {local && c === 'fluency' && ' (ước tính)'}</span></span>
            </label>
            <div className="row gap">
              <input type="range" min={0} max={100} step={5} value={draft.weights[c]} disabled={!draft.enabled[c] || (local && c === 'prosody')}
                aria-label={`Mức quan trọng: ${COMPONENT_LABELS[c].name}`} onChange={(e) => weight(c, Number(e.target.value))} />
              <span className="num">{draft.weights[c]}</span>
            </div>
          </div>
        ))}
        {local
          ? <p className="small muted">Chấm trên máy chưa đo được ngữ điệu, nên ngữ điệu không được tính; trôi chảy chỉ dựa vào chỗ bé ngừng lâu giữa các từ. Muốn chấm đủ cả hai thì cần khoá Azure (mục "Azure (tuỳ chọn)").</p>
          : <p className="small muted">Ngữ điệu chỉ có khi bài chấm theo giọng Mỹ (en-US). Bài chấm giọng Anh tự bỏ ngữ điệu ra khỏi công thức.</p>}
        {noneOn && <p className="warn">Chưa bật mặt nào có mức quan trọng lớn hơn 0, nên tạm tính theo "Phát âm đúng".</p>}

        <label className="row gap">
          <span>Mốc đạt</span>
          <input type="number" min={0} max={100} value={thresholdText} onChange={(e) => threshold(e.target.value)} style={{ width: 80 }} aria-label="Mốc đạt (0–100)" />
          <span className="muted small">câu được từ mốc này trở lên thì có dấu ✔</span>
        </label>

        <div className="example stack">
          <b>Điểm thật của con</b>
          {recent === null ? null : scores.length === 0
            ? <p className="muted">Con chưa có lượt nào được chấm. Cho con nói vài bài rồi quay lại đây để chọn mốc đạt.</p>
            : <>
              <p className="small muted">{scores.length} lượt gần nhất, tính theo cách đang chỉnh: {scores.map((v, i) => (
                <span key={i} className={isPassed(v, draft) ? 'ok' : undefined}>{v}%{i < scores.length - 1 ? ', ' : ''}</span>
              ))}</p>
              <p>Với mốc này, con đạt <b>{passedCount}/{scores.length} lượt</b>.</p>
            </>}
        </div>

        <div className="row gap">
          <button className="btn" onClick={() => setPreset(PRESETS.beginner)}>Về mặc định</button>
          <button className="btn btn-primary" onClick={async () => { await update({ formula: draft }); setSaved(true); }}>Lưu</button>
          {saved && <span className="ok">Đã lưu.</span>}
        </div>
      </div>
    </div>
  );
}
