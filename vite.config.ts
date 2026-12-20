import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { ORT_DIR, ortFiles } from './scripts/ortPlugin';

export default defineConfig({
  base: './',
  plugins: [react(), ortFiles()],
  define: { __ORT_DIR__: JSON.stringify(ORT_DIR) },
  // Bộ nghe giọng nói chạy trong Web Worker dạng module.
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
});
