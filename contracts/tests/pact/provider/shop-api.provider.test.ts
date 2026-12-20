import { Verifier } from '@pact-foundation/pact';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Verifies the storefront pact against a running shop-api (docker compose).
 * Provider states use the test-only endpoints, which are disabled in production builds.
 */
const PROVIDER_URL = process.env.SHOP_BASE_URL ?? 'http://localhost:3000';
function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is not set: run 'make vault' or see docs/security/secrets.md`);
  return value;
}

const PASSWORD = requiredEnv('LAB_USER_PASSWORD');

async function freshToken(): Promise<string> {
  const response = await fetch(`${PROVIDER_URL}/auth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'standard_user', password: PASSWORD }),
  });
  return (await response.json()).accessToken;
}

describe('shop-api provider verification', () => {
  it('honours the storefront contract', async () => {
    const token = await freshToken();
    const output = await new Verifier({
      provider: 'shop-api',
      providerBaseUrl: PROVIDER_URL,
      pactUrls: [join(import.meta.dirname, '../../../pacts/storefront-shop-api.json')],
      providerVersion: process.env.GITHUB_SHA ?? 'local',
      providerVersionBranch: process.env.GITHUB_REF_NAME ?? 'local',
      logLevel: 'warn',
      stateHandlers: {
        'the catalog is seeded': async () => {
          await fetch(`${PROVIDER_URL}/__test/reset`, { method: 'POST' });
        },
        'product 8 is sold out': async () => {
          await fetch(`${PROVIDER_URL}/__test/products/8/stock`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ stock: 0 }),
          });
        },
        'the customer is authenticated': async () => undefined,
      },
      // The consumer cannot know real credentials: the pact holds an example password and a
      // placeholder token, and the verifier swaps in the configured password and a provider token.
      requestFilter: (
        req: { headers: Record<string, string | string[] | undefined>; body?: unknown },
        _res: unknown,
        next: () => void,
      ) => {
        if (req.headers.authorization) req.headers.authorization = `Bearer ${token}`;
        const body = req.body as { password?: string } | undefined;
        if (body && typeof body === 'object' && 'password' in body) {
          body.password = PASSWORD;
          req.headers['content-length'] = String(Buffer.byteLength(JSON.stringify(body)));
        }
        next();
      },
    }).verifyProvider();
    expect(output).toBeDefined();
  });
});
