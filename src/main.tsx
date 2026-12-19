import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerRealSpeechService } from './azure/speechService';
import { createMockSpeech } from './azure/mockSpeech';
import { retryPending } from './lesson/pendingRetry';
import './styles.css';

// Chỉ dùng cho thử tự động: trang thử đặt window.__mockSpeechConfig trước khi trang chạy.
if (window.__mockSpeechConfig) window.__speechServiceOverride = createMockSpeech(window.__mockSpeechConfig);
registerRealSpeechService(async () => (await import('./azure/azureSpeech')).createAzureSpeech());

// Chấm lại các lượt nói chưa chấm được: lúc mở trang và mỗi khi có mạng lại.
const retry = () => { void retryPending().catch(() => {}); };
setTimeout(retry, 3000);
window.addEventListener('online', retry);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
