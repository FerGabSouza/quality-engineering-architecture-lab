import { describe, expect, it } from 'vitest';
import { TokenService } from '../src/domain/auth.js';
import { DomainError } from '../src/domain/errors.js';

const SECRET = 'unit-test-secret-0123456789';

describe('TokenService', () => {
  it('issues a token that verifies back to the same user', () => {
    const service = new TokenService(SECRET, 'pw');
    const { accessToken } = service.issue('standard_user', 'pw');
    expect(service.verify(`Bearer ${accessToken}`).username).toBe('standard_user');
  });

  it.each([
    ['unknown user', 'ghost', 'pw', 'unauthorized'],
    ['wrong password', 'standard_user', 'nope', 'unauthorized'],
    ['locked user', 'locked_out_user', 'pw', 'user-locked-out'],
  ])('rejects %s', (_label, username, password, type) => {
    const service = new TokenService(SECRET, 'pw');
    expect(() => service.issue(username, password)).toThrowError(
      expect.objectContaining({ type }) as DomainError,
    );
  });

  it('rejects tampered and expired tokens', () => {
    let now = Date.parse('2026-01-01T00:00:00Z');
    const service = new TokenService(SECRET, 'pw', () => now);
    const { accessToken } = service.issue('standard_user', 'pw');
    const [payload, signature] = accessToken.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'bulk_buyer', exp: 9_999_999_999 })).toString(
      'base64url',
    );

    expect(() => service.verify(`Bearer ${forged}.${signature}`)).toThrow(DomainError);
    expect(() => service.verify(`Bearer ${payload}`)).toThrow(DomainError);
    expect(() => service.verify(undefined)).toThrow(DomainError);

    now += 3601 * 1000;
    expect(() => service.verify(`Bearer ${accessToken}`)).toThrow(DomainError);
  });
});
