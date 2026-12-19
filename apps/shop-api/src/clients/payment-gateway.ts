import { problems } from '../domain/errors.js';
import type { PaymentGateway } from '../domain/types.js';

interface ChargeResponse {
  id: string;
  status: 'approved' | 'declined';
  declineReason?: string;
}

/**
 * HTTP adapter for the external payment provider. In the lab the provider is
 * WireMock, which lets tests drive declines, 5xx responses and slow responses.
 */
export class HttpPaymentGateway implements PaymentGateway {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
  ) {}

  async charge(request: { orderId: string; amountCents: number; cardNumber: string }) {
    let response: Response;
    try {
      response = await fetch(new URL('/v1/charges', this.baseUrl), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': request.orderId },
        body: JSON.stringify({
          amount: request.amountCents,
          currency: 'BRL',
          card: { number: request.cardNumber },
          reference: request.orderId,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        throw problems.paymentTimeout();
      }
      throw problems.paymentUnavailable();
    }

    if (response.status >= 500) {
      throw problems.paymentUnavailable();
    }
    const body = (await response.json()) as ChargeResponse;
    if (response.status === 402 || body.status === 'declined') {
      throw problems.paymentDeclined(body.declineReason ?? 'unknown');
    }
    return { paymentId: body.id };
  }
}
