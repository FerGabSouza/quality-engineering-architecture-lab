import { check, fail } from 'k6';
import http from 'k6/http';

export const BASE_URL = __ENV.SHOP_BASE_URL || 'http://localhost:3000';
const PASSWORD = __ENV.LAB_USER_PASSWORD;
if (!PASSWORD)
  throw new Error('LAB_USER_PASSWORD is not set: run make vault or see docs/security/secrets.md');
const JSON_HEADERS = { 'content-type': 'application/json' };

// 402 (declined card) is an expected business outcome, not an HTTP failure.
http.setResponseCallback(http.expectedStatuses({ min: 200, max: 299 }, 402));

export function login(username = 'standard_user') {
  const response = http.post(
    `${BASE_URL}/auth/token`,
    JSON.stringify({ username, password: PASSWORD }),
    {
      headers: JSON_HEADERS,
      tags: { name: 'POST /auth/token' },
    },
  );
  if (!check(response, { 'login 200': (r) => r.status === 200 })) {
    fail(`login failed with ${response.status}`);
  }
  return response.json('accessToken');
}

export function browse(category) {
  const url = category ? `${BASE_URL}/products?category=${category}` : `${BASE_URL}/products`;
  const response = http.get(url, { tags: { name: 'GET /products' } });
  check(response, {
    'products 200': (r) => r.status === 200,
    'products not empty': (r) => (r.json('items') || []).length > 0,
  });
  return response;
}

export function checkout(token, items, cardNumber) {
  const response = http.post(
    `${BASE_URL}/orders`,
    JSON.stringify({ items, payment: { cardNumber } }),
    {
      headers: { ...JSON_HEADERS, authorization: `Bearer ${token}` },
      tags: { name: 'POST /orders' },
    },
  );
  check(response, {
    'order accepted or declined': (r) => r.status === 201 || r.status === 402,
    'confirmed order has id': (r) => r.status !== 201 || typeof r.json('id') === 'string',
  });
  return response;
}

/** Raises stock so long runs measure the API, not an empty warehouse. */
export function provisionStock(productIds, stock = 1_000_000) {
  for (const id of productIds) {
    const response = http.put(
      `${BASE_URL}/__test/products/${id}/stock`,
      JSON.stringify({ stock }),
      {
        headers: JSON_HEADERS,
      },
    );
    if (response.status !== 204)
      fail(`could not provision stock for product ${id}: ${response.status}`);
  }
}
