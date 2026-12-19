/**
 * Domain errors are mapped to RFC 9457 problem details by the HTTP layer,
 * so tests can assert on a stable `type` instead of on free-text messages.
 */
export class DomainError extends Error {
  constructor(
    readonly type: string,
    readonly status: number,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const problems = {
  validation: (message: string, details?: Record<string, unknown>) =>
    new DomainError('validation-error', 400, message, details),
  unauthorized: () => new DomainError('unauthorized', 401, 'Missing or invalid bearer token'),
  lockedOut: () => new DomainError('user-locked-out', 403, 'User is locked out'),
  notFound: (resource: string) => new DomainError('not-found', 404, `${resource} not found`),
  outOfStock: (productId: number) =>
    new DomainError('out-of-stock', 409, `Insufficient stock for product ${productId}`, {
      productId,
    }),
  paymentDeclined: (reason: string) =>
    new DomainError('payment-declined', 402, 'Payment was declined', { reason }),
  paymentUnavailable: () =>
    new DomainError('payment-gateway-unavailable', 502, 'Payment gateway returned an error'),
  paymentTimeout: () =>
    new DomainError('payment-gateway-timeout', 504, 'Payment gateway did not respond in time'),
};
