import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, PASSWORD } from '../../fixtures/test.js';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(
  page: import('@playwright/test').Page,
  testInfo: import('@playwright/test').TestInfo,
) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  await testInfo.attach('axe-results.json', {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  });
  return results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

test.describe('WCAG 2.1 AA', () => {
  test('login screen has no violations', async ({ loginPage, page }, testInfo) => {
    await loginPage.open();
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('login error state has no violations', async ({ loginPage, page }, testInfo) => {
    await loginPage.open();
    await loginPage.login('locked_out_user', PASSWORD);
    await expect(loginPage.error).not.toBeEmpty();
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('catalog with items in the cart has no violations', async ({ signedIn, page }, testInfo) => {
    await signedIn.add('USB-C Cable 2m');
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('order confirmation has no violations', async ({
    signedIn,
    confirmationPage,
    page,
  }, testInfo) => {
    await signedIn.add('USB-C Cable 2m');
    await signedIn.checkout('4111111111111111');
    await expect(confirmationPage.heading).toBeVisible();
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('checkout form is operable with the keyboard only', async ({ signedIn, page }) => {
    await signedIn.add('USB-C Cable 2m');
    await signedIn.cardNumber.focus();
    await page.keyboard.type('4111111111111111');
    await page.keyboard.press('Tab');
    await expect(signedIn.placeOrder).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
  });
});
