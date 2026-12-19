import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;
const BASE_URL = process.env.SHOP_BASE_URL ?? 'http://localhost:3000';
const REPORT_DIR = process.env.REPORT_DIR ?? '../../reports/raw/playwright';

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  fullyParallel: true,
  forbidOnly: CI,
  // One retry in CI surfaces flaky tests as "flaky" in the report instead of hiding them.
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000, toHaveScreenshot: { maxDiffPixelRatio: 0.005, threshold: 0.05 } },
  reporter: [
    ['list'],
    ['html', { outputFolder: `${REPORT_DIR}/html`, open: 'never' }],
    ['junit', { outputFile: `${REPORT_DIR}/junit.xml` }],
    ['allure-playwright', { resultsDir: `${REPORT_DIR}/allure-results` }],
  ],
  outputDir: `${REPORT_DIR}/artifacts`,
  use: {
    baseURL: BASE_URL,
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testDir: './tests/e2e', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testDir: './tests/e2e', use: { ...devices['Desktop Safari'] } },
    {
      name: 'mobile-chrome',
      testDir: './tests/e2e',
      grep: /@smoke/,
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'accessibility',
      testDir: './tests/accessibility',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'visual',
      testDir: './tests/visual',
      // Baselines are generated in the official Playwright container so fonts match CI.
      snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      // Opt-in: functional smoke against the public SauceDemo site. Never used for load.
      name: 'public-saucedemo',
      testDir: './tests/public',
      use: { ...devices['Desktop Chrome'], baseURL: 'https://www.saucedemo.com' },
    },
  ],
});
