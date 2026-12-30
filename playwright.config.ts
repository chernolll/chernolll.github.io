import { defineConfig } from '@playwright/test';

const server = (fixture: string, port: number) => ({
  command: `node tests/serve.mjs tests/.out/${fixture} ${port}`,
  url: `http://127.0.0.1:${port}/`,
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { browserName: 'chromium', reducedMotion: 'reduce' },
  webServer: [server('notes', 4173), server('empty', 4174)],
});
