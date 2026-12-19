import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { TokenService } from '../src/domain/auth.js';
import { problems } from '../src/domain/errors.js';
import { OrderService } from '../src/domain/order-service.js';
import {
  InMemoryEventStore,
  InMemoryStore,
  RecordingPublisher,
  StubPaymentGateway,
} from './support/fakes.js';

/**
 * Component tests: the real HTTP layer and domain, with every out-of-process
 * dependency replaced by an in-memory fake. Fast enough to run on every commit.
 */
describe('shop-api component', () => {
  let app: FastifyInstance;
  let store: InMemoryStore;
  let payments: StubPaymentGateway;
  let publisher: RecordingPublisher;
  let token: string;
  const warnings: object[] = [];

  beforeEach(async () => {
    store = new InMemoryStore();
    payments = new StubPaymentGateway();
    publisher = new RecordingPublisher();
    const tokens = new TokenService('component-test-secret-123', 'pw');
    app = await buildApp({
      products: store,
      orders: store,
      eventStore: new InMemoryEventStore(),
      tokens,
      healthChecks: [{ name: 'postgres', check: async () => undefined }],
      logLevel: 'silent',
      orderService: new OrderService(store, store, payments, publisher, {
        warn: (obj) => warnings.push(obj),
      }),
    });
    token = tokens.issue('standard_user', 'pw').accessToken;
  });

  afterEach(async () => {
    await app.close();
  });

  const placeOrder = (body: object, auth = `Bearer ${token}`) =>
    app.inject({ method: 'POST', url: '/orders', headers: { authorization: auth }, payload: body });

  it('lists products filtered by category', async () => {
    const response = await app.inject('/products?category=electronics');
    expect(response.statusCode).toBe(200);
    const categories = response.json().items.map((item: { category: string }) => item.category);
    expect(new Set(categories)).toEqual(new Set(['electronics']));
  });

  it('returns problem details for an unknown product', async () => {
    const response = await app.inject('/products/999');
    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ type: 'https://lab.local/problems/not-found' });
  });

  it('confirms an order, charges the computed total and publishes an event', async () => {
    const response = await placeOrder({
      items: [{ productId: 2, quantity: 2 }],
      payment: { cardNumber: '4111111111111111' },
    });

    expect(response.statusCode).toBe(201);
    const order = response.json();
    expect(order).toMatchObject({
      status: 'CONFIRMED',
      customer: 'standard_user',
      totalCents: 10970,
    });
    expect(response.headers.location).toBe(`/orders/${order.id}`);
    expect(payments.calls).toEqual([
      { orderId: order.id, amountCents: 10970, cardNumber: '4111111111111111' },
    ]);
    expect(publisher.published).toHaveLength(1);
    expect(store.products[1].stock).toBe(98);
  });

  it('merges duplicate lines before checking stock', async () => {
    const response = await placeOrder({
      items: [
        { productId: 4, quantity: 6 },
        { productId: 4, quantity: 5 },
      ],
      payment: { cardNumber: '4111111111111111' },
    });
    expect(response.statusCode).toBe(409);
    expect(payments.calls).toHaveLength(0);
  });

  it.each([
    ['empty items', { items: [], payment: { cardNumber: '4111111111111111' } }],
    [
      'zero quantity',
      { items: [{ productId: 1, quantity: 0 }], payment: { cardNumber: '4111111111111111' } },
    ],
    [
      'quantity above limit',
      { items: [{ productId: 1, quantity: 51 }], payment: { cardNumber: '4111111111111111' } },
    ],
    [
      'non-numeric card',
      { items: [{ productId: 1, quantity: 1 }], payment: { cardNumber: 'abcd' } },
    ],
    ['missing payment', { items: [{ productId: 1, quantity: 1 }] }],
  ])('rejects %s with 400', async (_label, body) => {
    const response = await placeOrder(body);
    expect(response.statusCode).toBe(400);
    expect(response.json().type).toBe('https://lab.local/problems/validation-error');
  });

  it('requires a valid bearer token', async () => {
    const response = await placeOrder({ items: [] }, 'Bearer not-a-token');
    expect(response.statusCode).toBe(401);
  });

  it.each([
    ['declined', () => problems.paymentDeclined('insufficient_funds'), 402],
    ['gateway error', () => problems.paymentUnavailable(), 502],
    ['gateway timeout', () => problems.paymentTimeout(), 504],
  ])('maps payment %s to HTTP %i without persisting the order', async (_label, error, status) => {
    payments.behaviour = async () => {
      throw error();
    };
    const response = await placeOrder({
      items: [{ productId: 1, quantity: 1 }],
      payment: { cardNumber: '4000000000000002' },
    });
    expect(response.statusCode).toBe(status);
    expect(store.orders.size).toBe(0);
    expect(store.products[0].stock).toBe(25);
  });

  it('keeps the order when the broker is unavailable and logs a warning', async () => {
    publisher.failWith = new Error('connection closed');
    const response = await placeOrder({
      items: [{ productId: 1, quantity: 1 }],
      payment: { cardNumber: '4111111111111111' },
    });
    expect(response.statusCode).toBe(201);
    expect(warnings).toHaveLength(1);
  });

  it("hides other customers' orders", async () => {
    const created = await placeOrder({
      items: [{ productId: 1, quantity: 1 }],
      payment: { cardNumber: '4111111111111111' },
    });
    const other = new TokenService('component-test-secret-123', 'pw').issue('bulk_buyer', 'pw');
    const response = await app.inject({
      url: `/orders/${created.json().id}`,
      headers: { authorization: `Bearer ${other.accessToken}` },
    });
    expect(response.statusCode).toBe(404);
  });

  it('reports degraded health when a dependency is down', async () => {
    const degraded = await buildApp({
      products: store,
      orders: store,
      eventStore: new InMemoryEventStore(),
      tokens: new TokenService('component-test-secret-123', 'pw'),
      logLevel: 'silent',
      healthChecks: [
        { name: 'postgres', check: async () => undefined },
        { name: 'rabbitmq', check: async () => Promise.reject(new Error('down')) },
      ],
      orderService: new OrderService(store, store, payments, publisher, { warn: () => undefined }),
    });
    const response = await degraded.inject('/health');
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'degraded',
      checks: { postgres: 'up', rabbitmq: 'down' },
    });
    await degraded.close();
  });
});
