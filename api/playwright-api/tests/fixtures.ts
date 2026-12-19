import { test as base, expect, type APIRequestContext } from '@playwright/test';

const PASSWORD = process.env.LAB_USER_PASSWORD ?? 'lab-password';

export class ShopClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  static async as(request: APIRequestContext, username: string) {
    const response = await request.post('/auth/token', { data: { username, password: PASSWORD } });
    expect(response.status()).toBe(200);
    return new ShopClient(request, (await response.json()).accessToken);
  }

  private get headers(): Record<string, string> {
    return this.token ? { authorization: `Bearer ${this.token}` } : {};
  }

  postRawOrder(body: string) {
    return this.request.post('/orders', {
      headers: { ...this.headers, 'content-type': 'application/json' },
      data: body,
    });
  }

  placeOrder(data: unknown, headers: Record<string, string> = {}) {
    return this.request.post('/orders', { data, headers: { ...this.headers, ...headers } });
  }

  product(id: number) {
    return this.request.get(`/products/${id}`);
  }

  async setStock(productId: number, stock: number) {
    const response = await this.request.put(`/__test/products/${productId}/stock`, {
      data: { stock },
    });
    expect(response.status()).toBe(204);
  }
}

export const test = base.extend<{ customer: ShopClient }>({
  customer: async ({ request }, use) => use(await ShopClient.as(request, 'standard_user')),
});

export { expect };
