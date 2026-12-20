import { createReadStream, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** File chạy mô hình (onnxruntime WASM) đi kèm trang ở đường dẫn ort/, không tải từ CDN ngoài. */
export const ORT_FILES = ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm'];
function ortFiles(): Plugin {
  const dir = fileURLToPath(new URL('./node_modules/onnxruntime-web/dist', import.meta.url));
  return {
    name: 'ort-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.match(/\/ort\/([^/?]+)/)?.[1];
        if (!name || !ORT_FILES.includes(name)) return next();
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        createReadStream(join(dir, name)).pipe(res);
      });
    },
    generateBundle() {
      for (const f of ORT_FILES) this.emitFile({ type: 'asset', fileName: `ort/${f}`, source: readFileSync(join(dir, f)) });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), ortFiles()],
  // Bộ nghe giọng nói chạy trong Web Worker dạng module.
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
});
