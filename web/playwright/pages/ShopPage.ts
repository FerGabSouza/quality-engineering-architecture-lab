import { expect, type Locator, type Page } from '@playwright/test';

/** Catalog and cart share one screen, so they share one page object with focused locators. */
export class ShopPage {
  readonly heading: Locator;
  readonly categoryFilter: Locator;
  readonly products: Locator;
  readonly cartCount: Locator;
  readonly subtotal: Locator;
  readonly cardNumber: Locator;
  readonly placeOrder: Locator;
  readonly checkoutError: Locator;
  readonly sessionUser: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Products' });
    this.categoryFilter = page.getByLabel('Category');
    this.products = page.locator('#product-list li');
    this.cartCount = page.getByTestId('cart-count');
    this.subtotal = page.getByTestId('cart-subtotal');
    this.cardNumber = page.getByLabel('Card number');
    this.placeOrder = page.getByTestId('checkout-button');
    this.checkoutError = page.locator('#checkout-error');
    this.sessionUser = page.locator('#session-user');
  }

  /** The product's cart button, whether it reads "Add to cart" or "Sold out". */
  addButton(productName: string): Locator {
    return this.page.getByRole('listitem').filter({ hasText: productName }).getByRole('button');
  }

  async add(productName: string, times = 1) {
    for (let i = 0; i < times; i++) await this.addButton(productName).click();
  }

  async filterBy(category: 'outdoor' | 'electronics' | '') {
    await this.categoryFilter.selectOption(category);
  }

  async checkout(card: string) {
    await this.cardNumber.fill(card);
    await this.placeOrder.click();
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
    await expect(this.products.first()).toBeVisible();
  }
}
