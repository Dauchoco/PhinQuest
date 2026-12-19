import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyForm } from './KeyForm';
import { Banner } from '../common/Banner';
import { micErrorMessage } from '../../audio/micErrors';
import { useSettings } from '../settingsContext';

type Step = 'welcome' | 'key' | 'mic' | 'storage';

async function recordSeconds(seconds: number): Promise<Blob> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise<void>((r) => { rec.onstop = () => r(); });
    rec.start();
    await new Promise((r) => setTimeout(r, seconds * 1000));
    rec.stop();
    await done;
    return new Blob(chunks, { type: rec.mimeType });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

export function SetupPage() {
  const [step, setStep] = useState<Step>('welcome');
  const [micState, setMicState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const audioUrl = useRef<string | null>(null);
  const { update } = useSettings();
  const navigate = useNavigate();

  async function testMic() {
    setMicError(null);
    setMicState('recording');
    try {
      const blob = await recordSeconds(3);
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      audioUrl.current = URL.createObjectURL(blob);
      setMicState('recorded');
      void new Audio(audioUrl.current).play().catch(() => {});
    } catch (e) {
      setMicError(micErrorMessage(e));
      setMicState('idle');
    }
  }

  async function askPersist() {
    const ok = navigator.storage?.persist ? await navigator.storage.persist() : false;
    setPersisted(ok);
  }

  async function finish() {
    await update({ setupDone: true });
    navigate('/me/them-bai');
  }

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="card stack">
        {step === 'welcome' && (
          <>
            <h1>Chào mừng đến trang luyện nói tiếng Anh!</h1>
            <p>Mẹ đưa video hội thoại vào, máy tự tách từng câu. Bé nghe, nói lại và được chấm điểm. Mọi dữ liệu nằm
              ngay trong trình duyệt trên máy này.</p>
            <p>Thiết lập lần đầu gồm 3 bước: dán khoá Azure, thử micro, cho phép lưu dữ liệu.</p>
            <button className="btn btn-primary btn-big" onClick={() => setStep('key')}>Bắt đầu</button>
          </>
        )}
        {step === 'key' && (
          <>
            <h2>Bước 1/3: Khoá Azure</h2>
            <p>Khoá giúp máy tách lời từ video và chấm phát âm. Làm theo hướng dẫn để tạo khoá miễn phí.</p>
            <KeyForm onSaved={() => setTimeout(() => setStep('mic'), 600)} />
          </>
        )}
        {step === 'mic' && (
          <>
            <h2>Bước 2/3: Thử micro</h2>
            <p>Bấm nút, nói một câu trong 3 giây, máy sẽ phát lại cho nghe.</p>
            <div className="row">
              <button className="btn btn-primary" disabled={micState === 'recording'} onClick={testMic}>
                {micState === 'recording' ? 'Đang ghi… hãy nói' : micState === 'recorded' ? 'Thử lại' : '🎤 Nói thử'}
              </button>
              {micState === 'recorded' && (
                <button className="btn" onClick={() => audioUrl.current && void new Audio(audioUrl.current).play()}>🔊 Nghe lại</button>
              )}
            </div>
            {micError && <Banner kind="error">{micError}</Banner>}
            {micState === 'recorded' && (
              <>
                <p>Nghe rõ tiếng mình chưa?</p>
                <button className="btn btn-primary" onClick={() => setStep('storage')}>Nghe rõ, tiếp tục</button>
              </>
            )}
          </>
        )}
        {step === 'storage' && (
          <>
            <h2>Bước 3/3: Giữ dữ liệu cố định</h2>
            <p>Xin trình duyệt không tự xoá bài học và kết quả của bé khi máy đầy.</p>
            {persisted === null && <button className="btn btn-primary" onClick={askPersist}>Cho phép giữ dữ liệu</button>}
            {persisted === true && <Banner kind="ok">Trình duyệt đã đồng ý giữ dữ liệu.</Banner>}
            {persisted === false && (
              <Banner kind="warn">Trình duyệt chưa hứa giữ dữ liệu cố định. Vẫn dùng bình thường được, nhưng nhớ sao lưu
                thường xuyên (mục "Sao lưu").</Banner>
            )}
            <Banner kind="info">Lưu ý: đừng dùng "Xoá dữ liệu duyệt web" (cookie và dữ liệu trang web) cho trang này, vì sẽ mất bài và kết quả của bé.</Banner>
            {persisted !== null && <button className="btn btn-primary btn-big" onClick={finish}>Xong! Thêm bài đầu tiên</button>}
          </>
        )}
      </div>
    </div>
  );
}
