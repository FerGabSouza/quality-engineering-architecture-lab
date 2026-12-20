import { Ajv2020 } from 'ajv/dist/2020.js';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadSpec } from '../../support/openapi.js';

/**
 * Validates real responses from the running provider against the OpenAPI schemas.
 * Complements Pact: Pact covers what the storefront uses, this covers the whole published surface.
 */
const BASE_URL = process.env.SHOP_BASE_URL ?? 'http://localhost:3000';
function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is not set: run 'make vault' or see docs/security/secrets.md`);
  return value;
}

const PASSWORD = requiredEnv('LAB_USER_PASSWORD');

// ajv-formats is CommonJS-only; require() avoids default-export interop differences.
const addFormats = createRequire(import.meta.url)('ajv-formats') as (ajv: Ajv2020) => Ajv2020;

const spec = loadSpec() as { components: { schemas: Record<string, object> } };
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: 'lab', components: spec.components });
const validator = (name: string) => ajv.getSchema(`lab#/components/schemas/${name}`)!;

async function call(path: string, init: RequestInit = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  });
  return { response, body: await response.json() };
}

function expectValid(name: string, body: unknown) {
  const validate = validator(name);
  const valid = validate(body);
  expect(valid, JSON.stringify(validate.errors, null, 2)).toBe(true);
}

describe('provider conformance to OpenAPI', () => {
  let token: string;

  beforeAll(async () => {
    const { body } = await call('/auth/token', {
      method: 'POST',
      body: JSON.stringify({ username: 'standard_user', password: PASSWORD }),
    });
    token = body.accessToken;
  });

  it('GET /health -> Health', async () => {
    const { body } = await call('/health');
    expectValid('Health', body);
  });

  it('GET /products -> ProductList', async () => {
    const { response, body } = await call('/products');
    expect(response.status).toBe(200);
    expectValid('ProductList', body);
  });

  it('POST /orders -> Order, then GET /orders/{id}/events -> OrderEvent[]', async () => {
    const { response, body } = await call('/orders', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({
        items: [{ productId: 6, quantity: 1 }],
        payment: { cardNumber: '4111111111111111' },
      }),
    });
    expect(response.status).toBe(201);
    expectValid('Order', body);

    await expect
      .poll(
        async () =>
          (
            await call(`/orders/${body.id}/events`, {
              headers: { authorization: `Bearer ${token}` },
            })
          ).body.items.length,
        {
          timeout: 10_000,
        },
      )
      .toBe(2);
    const events = await call(`/orders/${body.id}/events`, {
      headers: { authorization: `Bearer ${token}` },
    });
    for (const event of events.body.items) expectValid('OrderEvent', event);
  });

  it.each([
    ['/products/999', {}, 404],
    ['/orders', { method: 'POST', body: '{}' }, 401],
    ['/auth/token', { method: 'POST', body: '{"username":"x"}' }, 400],
  ] as const)('%s returns a conforming Problem (%#)', async (path, init, status) => {
    const { response, body } = await call(path, init as RequestInit);
    expect(response.status).toBe(status);
    expect(response.headers.get('content-type')).toContain('application/problem+json');
    expectValid('Problem', body);
  });
});
