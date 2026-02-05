import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',

  // 로그인 세션 저장 (globalSetup)
  globalSetup: './e2e/auth.setup.ts',

  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:85',
    trace: 'on-first-retry',
    ...devices['Desktop Chrome'],
    storageState: 'e2e/.state/auth.json',
  },
});
