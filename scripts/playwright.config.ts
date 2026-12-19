import { defineConfig } from '@playwright/test';
import base from '../playwright.config';

/** Chạy các script chụp ảnh hướng dẫn và xuất PDF (không phải test). Chạy từ thư mục gốc: npm run screenshots */
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: ['screenshots.ts', 'guide-pdf.ts'],
  webServer: { ...(base.webServer as object), cwd: '..' } as typeof base.webServer,
});
