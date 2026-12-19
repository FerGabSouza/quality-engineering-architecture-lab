import { expect, test } from '../../fixtures/test.js';

/**
 * Failure modes that are hard to produce with the real backend are simulated at the
 * network layer. These tests stub only the request under test; everything else is real.
 */
test.describe('resilience with stubbed network responses', () => {
  test('a 500 from the order API shows a generic error and keeps the cart @regression', async ({
    signedIn,
    page,
  }) => {
    await page.route('**/orders', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/problem+json',
        body: '{"type":"x/internal-error","status":500}',
      }),
    );
    await signedIn.add('USB-C Cable 2m');
    await signedIn.checkout('4111111111111111');
    await expect(signedIn.checkoutError).toHaveText('Something went wrong. Please try again.');
    await expect(signedIn.cartCount).toHaveText('1');
  });

  test('a dropped connection during checkout re-enables the button @regression', async ({
    signedIn,
    page,
  }) => {
    await page.route('**/orders', (route) => route.abort('connectionreset'));
    await signedIn.add('USB-C Cable 2m');
    await signedIn.checkout('4111111111111111');
    await expect(signedIn.checkoutError).not.toBeEmpty();
    await expect(signedIn.placeOrder).toBeEnabled();
  });

  test('the place-order button is disabled while the request is pending @regression', async ({
    signedIn,
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/orders', async (route) => {
      await gate;
      await route.continue();
    });
    await signedIn.add('USB-C Cable 2m');
    await signedIn.checkout('4111111111111111');
    await expect(signedIn.placeOrder).toBeDisabled();
    release();
    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
  });
});
