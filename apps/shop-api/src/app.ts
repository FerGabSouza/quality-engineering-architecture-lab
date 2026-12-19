import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { z } from 'zod';
import type { TokenService } from './domain/auth.js';
import { DomainError, problems } from './domain/errors.js';
import type { OrderService } from './domain/order-service.js';
import type {
  EventStore,
  HealthCheck,
  OrderRepository,
  ProductRepository,
} from './domain/types.js';

export interface TestControls {
  reset(): Promise<void>;
  setStock(productId: number, stock: number): Promise<void>;
}

export interface AppDependencies {
  products: ProductRepository;
  orders: OrderRepository;
  orderService: OrderService;
  eventStore: EventStore;
  tokens: TokenService;
  healthChecks: HealthCheck[];
  logLevel?: string;
  storefrontDir?: string;
  testControls?: TestControls;
}

const OPENAPI_PATH = fileURLToPath(new URL('../openapi.yaml', import.meta.url));

const tokenRequest = z.object({ username: z.string().min(1), password: z.string().min(1) });
const orderRequest = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(20),
  payment: z.object({
    cardNumber: z.string().regex(/^\d{12,19}$/, 'cardNumber must be 12-19 digits'),
  }),
});

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw problems.validation('Request body is invalid', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: deps.logLevel ?? 'info', redact: ['req.headers.authorization'] },
    genReqId: (req) => (req.headers['x-request-id'] as string) ?? crypto.randomUUID(),
  });

  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof DomainError) {
      return reply
        .status(error.status)
        .type('application/problem+json')
        .send({
          type: `https://lab.local/problems/${error.type}`,
          title: error.message,
          status: error.status,
          instance: request.url,
          ...error.details,
        });
    }
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status < 500) {
      return reply
        .status(status)
        .type('application/problem+json')
        .send({
          type: 'https://lab.local/problems/bad-request',
          title: (error as Error).message,
          status,
          instance: request.url,
        });
    }
    request.log.error({ err: error }, 'unhandled error');
    return reply.status(500).type('application/problem+json').send({
      type: 'https://lab.local/problems/internal-error',
      title: 'Internal server error',
      status: 500,
      instance: request.url,
    });
  });

  app.get('/health', async (_request, reply) => {
    const results = await Promise.all(
      deps.healthChecks.map(async (dependency) => {
        try {
          await dependency.check();
          return [dependency.name, 'up'] as const;
        } catch {
          return [dependency.name, 'down'] as const;
        }
      }),
    );
    const checks = Object.fromEntries(results);
    const healthy = results.every(([, state]) => state === 'up');
    return reply.status(healthy ? 200 : 503).send({ status: healthy ? 'up' : 'degraded', checks });
  });

  app.get('/openapi.json', async () => YAML.parse(await readFile(OPENAPI_PATH, 'utf8')));

  app.post('/auth/token', async (request) => {
    const { username, password } = parse(tokenRequest, request.body);
    return deps.tokens.issue(username, password);
  });

  app.get('/products', async (request) => {
    const { category } = request.query as { category?: string };
    return { items: await deps.products.list(category) };
  });

  app.get('/products/:id', async (request) => {
    const id = Number((request.params as { id: string }).id);
    const product = Number.isInteger(id) ? await deps.products.findById(id) : undefined;
    if (!product) throw problems.notFound('Product');
    return product;
  });

  app.post('/orders', async (request, reply) => {
    const user = deps.tokens.verify(request.headers.authorization);
    const body = parse(orderRequest, request.body);
    const order = await deps.orderService.place({
      customer: user.username,
      items: body.items,
      cardNumber: body.payment.cardNumber,
    });
    return reply.status(201).header('location', `/orders/${order.id}`).send(order);
  });

  app.get('/orders/:id', async (request) => {
    const user = deps.tokens.verify(request.headers.authorization);
    const { id } = request.params as { id: string };
    const order = z.uuid().safeParse(id).success ? await deps.orders.findOrder(id) : undefined;
    // Another customer's order is reported as missing to avoid leaking its existence.
    if (!order || order.customer !== user.username) throw problems.notFound('Order');
    return order;
  });

  app.get('/orders/:id/events', async (request) => {
    const user = deps.tokens.verify(request.headers.authorization);
    const { id } = request.params as { id: string };
    const order = z.uuid().safeParse(id).success ? await deps.orders.findOrder(id) : undefined;
    if (!order || order.customer !== user.username) throw problems.notFound('Order');
    return { items: await deps.eventStore.listByOrder(id) };
  });

  if (deps.testControls) {
    const controls = deps.testControls;
    app.post('/__test/reset', async (_request, reply) => {
      await controls.reset();
      return reply.status(204).send();
    });
    app.put('/__test/products/:id/stock', async (request, reply) => {
      const id = Number((request.params as { id: string }).id);
      const { stock } = parse(z.object({ stock: z.number().int().min(0) }), request.body);
      await controls.setStock(id, stock);
      return reply.status(204).send();
    });
  }

  if (deps.storefrontDir) {
    await app.register(fastifyStatic, { root: deps.storefrontDir });
  }

  return app;
}
