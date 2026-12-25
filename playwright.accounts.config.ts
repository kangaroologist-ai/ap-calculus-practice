import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/accounts',
  testMatch: /.*\.spec\.ts/,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  fullyParallel: false,
  workers: 1,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  reporter: [
    ['list'],
    ['html', { outputFolder: 'artifacts/e2e-accounts/report', open: 'never' }],
  ],
  outputDir: 'artifacts/e2e-accounts/test-results',
  globalSetup: './tests/accounts/build.ts',
  use: {
    // The stand-in has its own certificate.
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
});
