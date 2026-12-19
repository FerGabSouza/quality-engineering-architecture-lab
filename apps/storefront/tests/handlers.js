import { http, HttpResponse } from 'msw';

export const BASE_URL = 'http://shop.test';

export const products = [
  {
    id: 1,
    sku: 'BKP-001',
    name: 'Trail Backpack 30L',
    category: 'outdoor',
    priceCents: 18990,
    stock: 2,
  },
  {
    id: 6,
    sku: 'CBL-006',
    name: 'USB-C Cable 2m',
    category: 'electronics',
    priceCents: 2990,
    stock: 500,
  },
  {
    id: 8,
    sku: 'MUG-008',
    name: 'Enamel Camping Mug',
    category: 'outdoor',
    priceCents: 2490,
    stock: 0,
  },
];

export const problem = (status, type) =>
  HttpResponse.json(
    { type: `https://lab.local/problems/${type}`, title: type, status },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );

/** Default happy-path handlers; individual tests override them with server.use(). */
export const handlers = [
  http.post(`${BASE_URL}/auth/token`, async ({ request }) => {
    const { username } = await request.json();
    if (username === 'locked_out_user') return problem(403, 'user-locked-out');
    return HttpResponse.json({ accessToken: 'token-123', expiresIn: 3600 });
  }),
  http.get(`${BASE_URL}/products`, ({ request }) => {
    const category = new URL(request.url).searchParams.get('category');
    return HttpResponse.json({
      items: products.filter((p) => !category || p.category === category),
    });
  }),
  http.post(`${BASE_URL}/orders`, async ({ request }) => {
    if (request.headers.get('authorization') !== 'Bearer token-123')
      return problem(401, 'unauthorized');
    const body = await request.json();
    return HttpResponse.json(
      {
        id: '0b7d2a43-5f0e-4a4e-9a55-3f4f0f3b0c11',
        customer: 'standard_user',
        status: 'CONFIRMED',
        items: body.items.map((item) => ({ ...item, name: 'x', unitPriceCents: 2990 })),
        subtotalCents: 2990,
        discountCents: 0,
        shippingCents: 990,
        totalCents: 3980,
        paymentId: 'pay_1',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      { status: 201 },
    );
  }),
];
