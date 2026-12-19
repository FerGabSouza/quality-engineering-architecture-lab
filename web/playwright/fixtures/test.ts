import { test as base, expect } from '@playwright/test';
import { ConfirmationPage } from '../pages/ConfirmationPage.js';
import { LoginPage } from '../pages/LoginPage.js';
import { ShopPage } from '../pages/ShopPage.js';

export const PASSWORD = process.env.LAB_USER_PASSWORD ?? 'lab-password';

interface Fixtures {
  loginPage: LoginPage;
  shopPage: ShopPage;
  confirmationPage: ConfirmationPage;
  /** Opens the storefront already signed in as standard_user. */
  signedIn: ShopPage;
  /** Test-only controls of the system under test, used to arrange state through the API. */
  sut: { setStock(productId: number, stock: number): Promise<void> };
}

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  shopPage: async ({ page }, use) => use(new ShopPage(page)),
  confirmationPage: async ({ page }, use) => use(new ConfirmationPage(page)),
  signedIn: async ({ loginPage, shopPage }, use) => {
    await loginPage.open();
    await loginPage.login('standard_user', PASSWORD);
    await shopPage.expectLoaded();
    await use(shopPage);
  },
  sut: async ({ request }, use) => {
    await use({
      async setStock(productId, stock) {
        const response = await request.put(`/__test/products/${productId}/stock`, {
          data: { stock },
        });
        expect(response.status()).toBe(204);
      },
    });
  },
});

export { expect };
