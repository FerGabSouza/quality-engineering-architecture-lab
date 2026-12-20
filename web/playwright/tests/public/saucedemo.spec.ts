import { expect, test } from '@playwright/test';

/**
 * Functional smoke against https://www.saucedemo.com, a site published for test practice.
 * Opt-in only (project "public-saucedemo"). The password comes from SAUCEDEMO_PASSWORD, like
 * every other credential in this repository.
 */
const SAUCEDEMO_PASSWORD = process.env.SAUCEDEMO_PASSWORD;

test.describe('SauceDemo public smoke', () => {
  test.beforeEach(async ({ page }) => {
    if (!SAUCEDEMO_PASSWORD) throw new Error('SAUCEDEMO_PASSWORD is not set');
    await page.goto('/');
    await page.locator('[data-test="username"]').fill('standard_user');
    await page.locator('[data-test="password"]').fill(SAUCEDEMO_PASSWORD);
    await page.locator('[data-test="login-button"]').click();
  });

  test('inventory lists six products', async ({ page }) => {
    await expect(page.locator('[data-test="inventory-item"]')).toHaveCount(6);
  });

  test('checkout of one item reaches the confirmation page', async ({ page }) => {
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="firstName"]').fill('Ana');
    await page.locator('[data-test="lastName"]').fill('Souza');
    await page.locator('[data-test="postalCode"]').fill('01000-000');
    await page.locator('[data-test="continue"]').click();
    await page.locator('[data-test="finish"]').click();
    await expect(page.locator('[data-test="complete-header"]')).toHaveText(
      'Thank you for your order!',
    );
  });
});
