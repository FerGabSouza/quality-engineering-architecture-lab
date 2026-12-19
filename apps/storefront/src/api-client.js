/**
 * Thin HTTP client shared by the storefront UI, its component tests and the
 * Pact consumer tests, so the contract is generated from production code.
 */
export class ApiError extends Error {
  constructor(status, problem) {
    super(problem?.title ?? `HTTP ${status}`);
    this.status = status;
    this.problemType = problem?.type?.split('/').pop() ?? 'unknown';
    this.problem = problem;
  }
}

export function createApiClient({ baseUrl = '', fetchImpl = (...args) => fetch(...args) } = {}) {
  let token;

  async function request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = { accept: 'application/json' };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (auth) headers.authorization = `Bearer ${token}`;
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload =
      response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) throw new ApiError(response.status, payload);
    return payload;
  }

  return {
    setToken(value) {
      token = value;
    },
    async login(username, password) {
      const result = await request('/auth/token', { method: 'POST', body: { username, password } });
      token = result.accessToken;
      return result;
    },
    listProducts(category) {
      const query = category ? `?category=${encodeURIComponent(category)}` : '';
      return request(`/products${query}`).then((result) => result.items);
    },
    getProduct(id) {
      return request(`/products/${id}`);
    },
    placeOrder(items, cardNumber) {
      return request('/orders', {
        method: 'POST',
        body: { items, payment: { cardNumber } },
        auth: true,
      });
    },
    getOrder(id) {
      return request(`/orders/${id}`, { auth: true });
    },
  };
}
