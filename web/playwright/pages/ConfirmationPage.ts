import type { Locator, Page } from '@playwright/test';

export class ConfirmationPage {
  readonly heading: Locator;
  readonly orderId: Locator;
  readonly shipping: Locator;
  readonly total: Locator;
  readonly continueShopping: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Order confirmed' });
    this.orderId = page.getByTestId('order-id');
    this.shipping = page.locator('#order-shipping');
    this.total = page.getByTestId('order-total');
    this.continueShopping = page.getByRole('button', { name: 'Continue shopping' });
  }
}
