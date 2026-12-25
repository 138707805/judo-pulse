import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// 테스트는 매일 바뀌는 자동 수집 데이터 대신 고정 스냅숏(src/test/fixtures)을 읽는다.
// 수집 결과에 따라 테스트가 깨져 매일 수집·배포가 멈추지 않게 하기 위함 — 실제 데이터 검증은 liveData.test.ts.
const fixture = (name: string) => ({
  find: new RegExp(`^\\./${name.replace('.', '\\.')}$`),
  replacement: fileURLToPath(new URL(`./src/test/fixtures/${name}`, import.meta.url)),
});

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: { target: 'es2022', sourcemap: false },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    alias: [fixture('synced-events.json'), fixture('sync-meta.json'), fixture('synced-news.json')],
  },
});
