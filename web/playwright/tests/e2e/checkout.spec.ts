import paymentScenarios from '../../../../test-data/shop/payment-scenarios.json' with { type: 'json' };
import { expect, test, PASSWORD } from '../../fixtures/test.js';

const USER_MESSAGES: Record<string, string> = {
  'payment-declined': 'Your card was declined. Try another card.',
  'payment-gateway-unavailable': 'Payments are temporarily unavailable. Please try again.',
  'payment-gateway-timeout': 'The payment provider took too long to answer. You were not charged.',
};

test.describe('checkout', () => {
  test('customer buys a product with an approved card @smoke', async ({
    signedIn,
    confirmationPage,
  }) => {
    await signedIn.add('USB-C Cable 2m', 2);
    await expect(signedIn.cartCount).toHaveText('2');
    await expect(signedIn.subtotal).toHaveText('R$\u00a059,80');

    await signedIn.checkout('4111 1111 1111 1111');

    await expect(confirmationPage.heading).toBeVisible();
    await expect(confirmationPage.orderId).toHaveText(/^[0-9a-f-]{36}$/);
    await expect(confirmationPage.shipping).toHaveText('R$\u00a09,90');
    await expect(confirmationPage.total).toHaveText('R$\u00a069,70');
  });

  test('orders above R$ 100 ship for free @regression', async ({ signedIn, confirmationPage }) => {
    await signedIn.add('Trail Backpack 30L');
    await signedIn.checkout('4111111111111111');
    await expect(confirmationPage.shipping).toHaveText('Free');
    await expect(confirmationPage.total).toHaveText('R$\u00a0189,90');
  });

  for (const scenario of paymentScenarios.filter((s) => s.problemType)) {
    test(`payment failure "${scenario.name}" keeps the cart and explains the problem @regression`, async ({
      signedIn,
    }) => {
      test.slow(scenario.problemType === 'payment-gateway-timeout');
      await signedIn.add('Insulated Bottle 750ml');
      await signedIn.checkout(scenario.cardNumber);

      await expect(signedIn.checkoutError).toHaveText(USER_MESSAGES[scenario.problemType!]);
      await expect(signedIn.cartCount).toHaveText('1');
    });
  }

  test('sold-out products cannot be added @regression', async ({ signedIn }) => {
    await expect(signedIn.addButton('Enamel Camping Mug')).toBeDisabled();
    await expect(signedIn.addButton('Enamel Camping Mug')).toHaveText('Sold out');
  });

  test('cart refuses more units than the stock shown @regression', async ({
    sut,
    signedIn,
    page,
  }) => {
    // Product 7 is reserved for this test (see test-data/README.md).
    await sut.setStock(7, 2);
    await page.reload();
    await page.getByLabel('Username').fill('standard_user');
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByTestId('login-button').click();

    await signedIn.add('NTAG215 Sticker Pack', 3);
    await expect(signedIn.cartCount).toHaveText('2');
    await expect(signedIn.checkoutError).toHaveText(
      'Only 2 units of NTAG215 Sticker Pack available',
    );
  });

  test('category filter shows only matching products @regression', async ({ signedIn }) => {
    await signedIn.filterBy('electronics');
    await expect(signedIn.products).toHaveCount(4);
    await expect(signedIn.addButton('Trail Backpack 30L')).toHaveCount(0);
  });
});

test.describe('sign in', () => {
  test('locked-out user sees an explanation @smoke', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login('locked_out_user', PASSWORD);
    await expect(loginPage.error).toHaveText('This user has been locked out.');
  });

  test('wrong password is rejected @regression', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login('standard_user', 'not-the-password');
    await expect(loginPage.error).toHaveText('Username and password do not match.');
  });

  test('signing out returns to the login form @regression', async ({
    signedIn,
    page,
    loginPage,
  }) => {
    await signedIn.add('USB-C Cable 2m');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(loginPage.submit).toBeVisible();
  });
});
