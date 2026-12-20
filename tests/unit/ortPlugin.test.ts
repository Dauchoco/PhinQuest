// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ORT_DIR, ORT_FILES, ortFiles } from '../../scripts/ortPlugin';

describe('file chạy mô hình (ort)', () => {
  it('đường dẫn có số phiên bản onnxruntime, để bản mới không dùng nhầm file cũ trong bộ nhớ đệm', () => {
    expect(ORT_DIR).toMatch(/^ort\/\d+\.\d+\.\d+[^/]*\/$/);
  });
  it('khi build: phát hành file vào ORT_DIR và bỏ bản .wasm thừa Vite tự chép vào assets/', () => {
    const emitted: string[] = [];
    const bundle: Record<string, { type: string; fileName: string }> = {
      'assets/ort-wasm-simd-threaded.asyncify-CxOG5pUO.wasm': { type: 'asset', fileName: 'assets/ort-wasm-simd-threaded.asyncify-CxOG5pUO.wasm' },
      'assets/index-abc.js': { type: 'chunk', fileName: 'assets/index-abc.js' },
    };
    const plugin = ortFiles();
    const ctx = { emitFile: (f: { fileName: string }) => { emitted.push(f.fileName); return ''; } };
    (plugin.generateBundle as unknown as (this: typeof ctx, o: unknown, b: typeof bundle) => void).call(ctx, {}, bundle);
    expect(emitted.sort()).toEqual(ORT_FILES.map((f) => ORT_DIR + f).sort());
    expect(Object.keys(bundle)).toEqual(['assets/index-abc.js']);
  });
});
