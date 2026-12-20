import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

// Placeholder values that only satisfy the schema; no real credential is involved.
const required = {
  DATABASE_URL: 'postgres://lab:placeholder@localhost:5432/shop',
  RABBITMQ_URL: 'amqp://lab:placeholder@localhost:5672',
  TOKEN_SECRET: 'x'.repeat(32),
  LAB_USER_PASSWORD: 'y'.repeat(12),
};

describe('loadConfig', () => {
  it('accepts the required credentials and applies defaults for the rest', () => {
    const config = loadConfig({ ...required });

    expect(config.PORT).toBe(3000);
    expect(config.ENABLE_TEST_ENDPOINTS).toBe(false);
    expect(config.TOKEN_SECRET).toBe(required.TOKEN_SECRET);
  });

  it.each(['DATABASE_URL', 'RABBITMQ_URL', 'TOKEN_SECRET', 'LAB_USER_PASSWORD'] as const)(
    'has no default for %s',
    (key) => {
      const env: Record<string, string> = { ...required };
      delete env[key];

      expect(() => loadConfig(env)).toThrow(key);
    },
  );

  it('rejects a token secret shorter than 32 characters', () => {
    expect(() => loadConfig({ ...required, TOKEN_SECRET: 'short' })).toThrow('TOKEN_SECRET');
  });

  it('rejects a user password shorter than 12 characters', () => {
    expect(() => loadConfig({ ...required, LAB_USER_PASSWORD: 'short' })).toThrow(
      'LAB_USER_PASSWORD',
    );
  });

  it('turns ENABLE_TEST_ENDPOINTS into a boolean', () => {
    expect(loadConfig({ ...required, ENABLE_TEST_ENDPOINTS: 'true' }).ENABLE_TEST_ENDPOINTS).toBe(
      true,
    );
  });
});
