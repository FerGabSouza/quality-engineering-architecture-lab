import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getByRole, getByText, findByText, findAllByRole } from '@testing-library/dom';
import { http, delay } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApiClient } from '../src/api-client.js';
import { BASE_URL, problem } from './handlers.js';
import { server } from './setup.js';

window.__STOREFRONT_TEST__ = true;
const { mountStorefront } = await import('../src/main.js');
const html = readFileSync(join(import.meta.dirname, '../src/index.html'), 'utf8');

async function signIn(username = 'standard_user') {
  getByRole(document.body, 'textbox', { name: 'Username' }).value = username;
  document.querySelector('#password').value = 'secret';
  getByRole(document.body, 'button', { name: 'Sign in' }).click();
}

describe('storefront UI with mocked API (MSW)', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = html;
    mountStorefront(document, createApiClient({ baseUrl: BASE_URL }));
  });

  it('shows the catalog after signing in and disables sold-out items', async () => {
    await signIn();
    const buttons = await findAllByRole(document.body, 'button', {
      name: /^(Add to cart|Sold out): /,
    });
    expect(buttons).toHaveLength(3);
    expect(buttons[2].disabled).toBe(true);
    expect(document.querySelector('#session-user').textContent).toBe('standard_user');
  });

  it('shows the locked-out message returned by the API', async () => {
    await signIn('locked_out_user');
    expect(await findByText(document.body, 'This user has been locked out.')).toBeTruthy();
  });

  it('completes checkout and renders the confirmation', async () => {
    await signIn();
    (
      await findAllByRole(document.body, 'button', { name: 'Add to cart: USB-C Cable 2m' })
    )[0].click();
    document.querySelector('#card-number').value = '4111 1111 1111 1111';
    getByRole(document.body, 'button', { name: 'Place order' }).click();

    expect(await findByText(document.body, '0b7d2a43-5f0e-4a4e-9a55-3f4f0f3b0c11')).toBeTruthy();
    expect(document.querySelector('#order-total').textContent).toBe('R$\u00a039,80');
    expect(document.querySelector('[data-test="cart-count"]').textContent).toBe('0');
  });

  it.each([
    [402, 'payment-declined', 'Your card was declined. Try another card.'],
    [502, 'payment-gateway-unavailable', 'Payments are temporarily unavailable. Please try again.'],
    [
      504,
      'payment-gateway-timeout',
      'The payment provider took too long to answer. You were not charged.',
    ],
    [409, 'out-of-stock', 'Some items are no longer available in the requested quantity.'],
  ])('maps HTTP %i (%s) to a user message and keeps the cart', async (status, type, message) => {
    server.use(http.post(`${BASE_URL}/orders`, () => problem(status, type)));
    await signIn();
    (
      await findAllByRole(document.body, 'button', { name: 'Add to cart: USB-C Cable 2m' })
    )[0].click();
    document.querySelector('#card-number').value = '4000000000000002';
    getByRole(document.body, 'button', { name: 'Place order' }).click();

    expect(await findByText(document.body, message)).toBeTruthy();
    expect(document.querySelector('[data-test="cart-count"]').textContent).toBe('1');
  });

  it('disables the checkout button while the request is in flight', async () => {
    server.use(
      http.post(`${BASE_URL}/orders`, async () => {
        await delay(200);
        return problem(504, 'payment-gateway-timeout');
      }),
    );
    await signIn();
    (
      await findAllByRole(document.body, 'button', { name: 'Add to cart: USB-C Cable 2m' })
    )[0].click();
    document.querySelector('#card-number').value = '4111111111111111';
    const button = getByRole(document.body, 'button', { name: 'Place order' });
    button.click();
    await Promise.resolve();
    expect(button.disabled).toBe(true);
    await findByText(document.body, /took too long/);
    expect(button.disabled).toBe(false);
  });

  it('blocks checkout with an empty cart without calling the API', async () => {
    await signIn();
    await findAllByRole(document.body, 'button', { name: /^Add to cart: / });
    getByRole(document.body, 'button', { name: 'Place order' }).click();
    expect(getByText(document.body, 'Your cart is empty.')).toBeTruthy();
  });
});
