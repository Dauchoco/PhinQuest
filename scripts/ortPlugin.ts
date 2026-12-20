import { createReadStream, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const ortDist = fileURLToPath(new URL('../node_modules/onnxruntime-web/dist', import.meta.url));
const ortVersion = (JSON.parse(readFileSync(join(ortDist, '..', 'package.json'), 'utf8')) as { version: string }).version;

/** File chạy mô hình (onnxruntime WASM) đi kèm trang, không tải từ CDN ngoài. */
export const ORT_FILES = ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm'];
/** Thư mục có số phiên bản: nâng onnxruntime thì đổi đường dẫn, trình duyệt không ghép file mới với file cũ trong bộ nhớ đệm. */
export const ORT_DIR = `ort/${ortVersion}/`;

export function ortFiles(): Plugin {
  return {
    name: 'ort-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.match(/\/ort\/[^/]+\/([^/?]+)/)?.[1];
        if (!name || !ORT_FILES.includes(name)) return next();
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        createReadStream(join(ortDist, name)).pipe(res);
      });
    },
    generateBundle(_options, bundle) {
      // Vite tự chép thêm một bản .wasm (26 MB) vào assets/ mà trang không dùng (Worker lấy file ở ORT_DIR): bỏ đi.
      for (const key of Object.keys(bundle)) {
        if (/^assets\/ort-wasm[^/]*\.wasm$/.test(bundle[key].fileName)) delete bundle[key];
      }
      for (const f of ORT_FILES) this.emitFile({ type: 'asset', fileName: ORT_DIR + f, source: readFileSync(join(ortDist, f)) });
    },
  };
}
