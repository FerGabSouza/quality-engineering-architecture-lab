import { expect, test, PASSWORD } from '../../fixtures/test.js';

/**
 * Visual baselines live next to this spec and are only valid for the Linux Playwright
 * container (see docs/test-strategy). Dynamic values are masked, not stubbed.
 */
test.describe('visual regression', () => {
  test('login screen', async ({ loginPage, page }) => {
    await loginPage.open();
    await expect(page).toHaveScreenshot('login.png', { fullPage: true });
  });

  test('login error', async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.login('locked_out_user', PASSWORD);
    await expect(loginPage.error).not.toBeEmpty();
    await expect(page.locator('#login-view')).toHaveScreenshot('login-error.png');
  });

  test('catalog with a filled cart', async ({ signedIn, page }) => {
    await signedIn.add('Trail Backpack 30L');
    await signedIn.add('USB-C Cable 2m', 2);
    await expect(page).toHaveScreenshot('catalog-cart.png', { fullPage: true });
  });

  test('order confirmation', async ({ signedIn, confirmationPage, page }) => {
    await signedIn.add('USB-C Cable 2m');
    await signedIn.checkout('4111111111111111');
    await expect(confirmationPage.heading).toBeVisible();
    await expect(page).toHaveScreenshot('confirmation.png', { mask: [confirmationPage.orderId] });
  });
});
