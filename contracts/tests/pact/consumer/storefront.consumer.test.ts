import { MatchersV3, PactV4 } from '@pact-foundation/pact';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// The contract is generated from the production client, not from a test double of it.
import { createApiClient } from '../../../../apps/storefront/src/api-client.js';

const { eachLike, like, integer, string, regex, uuid, datetime } = MatchersV3;

const pact = new PactV4({
  consumer: 'storefront',
  provider: 'shop-api',
  dir: join(import.meta.dirname, '../../../pacts'),
  logLevel: 'warn',
});

const product = {
  id: integer(1),
  sku: regex('^[A-Z]{3}-\\d{3}$', 'BKP-001'),
  name: string('Trail Backpack 30L'),
  category: regex('^(outdoor|electronics)$', 'outdoor'),
  priceCents: integer(18990),
  stock: integer(25),
};

const problem = (type: string, status: number) => ({
  type: regex(`^https://lab\\.local/problems/${type}$`, `https://lab.local/problems/${type}`),
  title: string('Problem title'),
  status: integer(status),
});

/** Errors are RFC 9457 documents; the storefront relies on the media type, so the contract pins it. */
// The consumer test talks to the Pact mock server; the password is an example value only.
const EXAMPLE_PASSWORD = 'example-password';

const PROBLEM_HEADERS = {
  'content-type': regex('^application/problem\\+json.*', 'application/problem+json'),
};

describe('storefront -> shop-api', () => {
  it('logs in and keeps the token', async () => {
    await pact
      .addInteraction()
      .uponReceiving('a login with valid credentials')
      .withRequest('POST', '/auth/token', (builder) =>
        builder
          .headers({ 'content-type': 'application/json' })
          .jsonBody({ username: 'standard_user', password: like(EXAMPLE_PASSWORD) }),
      )
      .willRespondWith(200, (builder) =>
        builder.jsonBody({ accessToken: string('header.signature'), expiresIn: integer(3600) }),
      )
      .executeTest(async (server) => {
        const api = createApiClient({ baseUrl: server.url });
        const result = await api.login('standard_user', EXAMPLE_PASSWORD);
        expect(result.expiresIn).toBe(3600);
      });
  });

  it('shows the locked-out message for a locked user', async () => {
    await pact
      .addInteraction()
      .uponReceiving('a login for a locked-out user')
      .withRequest('POST', '/auth/token', (builder) =>
        builder.jsonBody({ username: 'locked_out_user', password: like(EXAMPLE_PASSWORD) }),
      )
      .willRespondWith(403, (builder) =>
        builder.headers(PROBLEM_HEADERS).jsonBody(problem('user-locked-out', 403)),
      )
      .executeTest(async (server) => {
        const api = createApiClient({ baseUrl: server.url });
        await expect(api.login('locked_out_user', EXAMPLE_PASSWORD)).rejects.toMatchObject({
          status: 403,
          problemType: 'user-locked-out',
        });
      });
  });

  it('lists products of a category', async () => {
    await pact
      .addInteraction()
      .given('the catalog is seeded')
      .uponReceiving('a request for outdoor products')
      .withRequest('GET', '/products', (builder) => builder.query({ category: 'outdoor' }))
      .willRespondWith(200, (builder) => builder.jsonBody({ items: eachLike(product) }))
      .executeTest(async (server) => {
        const items = await createApiClient({ baseUrl: server.url }).listProducts('outdoor');
        expect(items[0].sku).toBe('BKP-001');
      });
  });

  it('places an order with an approved card', async () => {
    await pact
      .addInteraction()
      .given('the catalog is seeded')
      .given('the customer is authenticated')
      .uponReceiving('an order paid with an approved card')
      .withRequest('POST', '/orders', (builder) =>
        builder
          .headers({
            authorization: regex('^Bearer .+$', 'Bearer token'),
            'content-type': 'application/json',
          })
          .jsonBody({
            items: eachLike({ productId: integer(6), quantity: integer(2) }),
            payment: { cardNumber: '4111111111111111' },
          }),
      )
      .willRespondWith(201, (builder) =>
        builder.jsonBody({
          id: uuid('0b7d2a43-5f0e-4a4e-9a55-3f4f0f3b0c11'),
          status: 'CONFIRMED',
          shippingCents: integer(990),
          totalCents: integer(6970),
          createdAt: datetime("yyyy-MM-dd'T'HH:mm:ss.SSSX", '2026-01-01T00:00:00.000Z'),
        }),
      )
      .executeTest(async (server) => {
        const api = createApiClient({ baseUrl: server.url });
        api.setToken('token');
        const order = await api.placeOrder([{ productId: 6, quantity: 2 }], '4111111111111111');
        expect(order.status).toBe('CONFIRMED');
      });
  });

  it('receives a problem when the card is declined', async () => {
    await pact
      .addInteraction()
      .given('the catalog is seeded')
      .given('the customer is authenticated')
      .uponReceiving('an order paid with a card that is declined')
      .withRequest('POST', '/orders', (builder) =>
        builder.headers({ authorization: regex('^Bearer .+$', 'Bearer token') }).jsonBody({
          items: eachLike({ productId: integer(6), quantity: integer(1) }),
          payment: { cardNumber: '4000000000000002' },
        }),
      )
      .willRespondWith(402, (builder) =>
        builder.headers(PROBLEM_HEADERS).jsonBody(problem('payment-declined', 402)),
      )
      .executeTest(async (server) => {
        const api = createApiClient({ baseUrl: server.url });
        api.setToken('token');
        await expect(
          api.placeOrder([{ productId: 6, quantity: 1 }], '4000000000000002'),
        ).rejects.toMatchObject({
          status: 402,
          problemType: 'payment-declined',
        });
      });
  });

  it('receives out-of-stock for a sold-out product', async () => {
    await pact
      .addInteraction()
      .given('product 8 is sold out')
      .given('the customer is authenticated')
      .uponReceiving('an order for a sold-out product')
      .withRequest('POST', '/orders', (builder) =>
        builder.headers({ authorization: regex('^Bearer .+$', 'Bearer token') }).jsonBody({
          items: [{ productId: 8, quantity: 1 }],
          payment: { cardNumber: '4111111111111111' },
        }),
      )
      .willRespondWith(409, (builder) =>
        builder.headers(PROBLEM_HEADERS).jsonBody(problem('out-of-stock', 409)),
      )
      .executeTest(async (server) => {
        const api = createApiClient({ baseUrl: server.url });
        api.setToken('token');
        await expect(
          api.placeOrder([{ productId: 8, quantity: 1 }], '4111111111111111'),
        ).rejects.toMatchObject({
          problemType: 'out-of-stock',
        });
      });
  });
});
