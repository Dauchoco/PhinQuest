import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerSpeechEngine } from './azure/speechService';
import { createMockSpeech } from './azure/mockSpeech';
import { retryPending } from './lesson/pendingRetry';
import { cleanupOrphanVideos } from './lesson/orphanVideos';
import './styles.css';

// Chỉ dùng cho thử tự động: trang thử đặt window.__mockSpeechConfig trước khi trang chạy.
if (window.__mockSpeechConfig) window.__speechServiceOverride = createMockSpeech(window.__mockSpeechConfig);
registerSpeechEngine('azure', async () => (await import('./azure/azureSpeech')).createAzureSpeech());
registerSpeechEngine('local', async () => (await import('./local/localSpeech')).createLocalSpeech());

// Chấm lại các lượt nói chưa chấm được: lúc mở trang và mỗi khi có mạng lại.
const retry = () => { void retryPending().catch(() => {}); };
setTimeout(retry, 3000);
// Dọn video sót lại khi lần trước tab bị đóng giữa lúc thêm bài.
setTimeout(() => { void cleanupOrphanVideos().catch(() => {}); }, 5000);
window.addEventListener('online', retry);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
