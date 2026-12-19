import { defineConfig } from '@playwright/test';

const REPORT_DIR = process.env.REPORT_DIR ?? '../../reports/raw/playwright-api';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${REPORT_DIR}/html`, open: 'never' }],
    ['junit', { outputFile: `${REPORT_DIR}/junit.xml` }],
    ['allure-playwright', { resultsDir: `${REPORT_DIR}/allure-results` }],
  ],
  use: {
    baseURL: process.env.SHOP_BASE_URL ?? 'http://localhost:3000',
    extraHTTPHeaders: { accept: 'application/json' },
  },
});
