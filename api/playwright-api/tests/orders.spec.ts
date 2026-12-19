import invalidOrders from '../../../test-data/shop/invalid-orders.json' with { type: 'json' };
import { expect, test } from './fixtures.js';

const order = (productId: number, quantity = 1, cardNumber = '4111111111111111') => ({
  items: [{ productId, quantity }],
  payment: { cardNumber },
});

test.describe('orders API', () => {
  test('concurrent checkouts never oversell the last units @smoke', async ({ customer }) => {
    // Product 5 is reserved for this test (see test-data/README.md).
    await customer.setStock(5, 5);

    const responses = await Promise.all(
      Array.from({ length: 12 }, () => customer.placeOrder(order(5))),
    );
    const statuses = responses.map((response) => response.status()).sort();

    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 409)).toHaveLength(7);
    expect((await (await customer.product(5)).json()).stock).toBe(0);
  });

  test('propagates the caller request id for log correlation', async ({ customer }) => {
    const response = await customer.placeOrder(order(6), { 'x-request-id': 'trace-abc-123' });
    expect(response.status()).toBe(201);
    expect(response.headers()['x-request-id']).toBe('trace-abc-123');
  });

  test('responds within the payment timeout budget when the gateway hangs', async ({
    customer,
  }) => {
    const started = Date.now();
    const response = await customer.placeOrder(order(6, 1, '4000000000000119'));
    const elapsed = Date.now() - started;

    expect(response.status()).toBe(504);
    // The gateway delays 5 s; the API must give up at its 2 s budget, not wait for it.
    expect(elapsed).toBeGreaterThanOrEqual(1900);
    expect(elapsed).toBeLessThan(3500);
  });

  test('malformed JSON is a client error, not a server error', async ({ customer }) => {
    const response = await customer.postRawOrder('{"items": [');
    expect(response.status()).toBe(400);
    expect(response.headers()['content-type']).toContain('application/problem+json');
  });

  for (const invalid of invalidOrders) {
    test(`rejects invalid order: ${invalid.name}`, async ({ customer }) => {
      const response = await customer.placeOrder(invalid.body);
      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body.issues.map((issue: { path: string }) => issue.path)).toContain(
        invalid.invalidField,
      );
    });
  }
});
