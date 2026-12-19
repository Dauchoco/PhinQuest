import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerRealSpeechService } from './azure/speechService';
import { createMockSpeech } from './azure/mockSpeech';
import './styles.css';

// Chỉ dùng cho thử tự động: trang thử đặt window.__mockSpeechConfig trước khi trang chạy.
if (window.__mockSpeechConfig) window.__speechServiceOverride = createMockSpeech(window.__mockSpeechConfig);
registerRealSpeechService(async () => (await import('./azure/azureSpeech')).createAzureSpeech());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
