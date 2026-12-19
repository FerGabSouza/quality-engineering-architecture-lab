import { request } from '@playwright/test';

/** Restores seed data once per run. Disable with RESET_SUT=false when sharing an environment. */
export default async function globalSetup() {
  if (process.env.RESET_SUT === 'false') return;
  const context = await request.newContext({
    baseURL: process.env.SHOP_BASE_URL ?? 'http://localhost:3000',
  });
  const response = await context.post('/__test/reset');
  if (response.status() !== 204) throw new Error(`SUT reset failed with HTTP ${response.status()}`);
  await context.dispose();
}
