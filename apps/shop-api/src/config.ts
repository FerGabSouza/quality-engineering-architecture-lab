import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().default(3000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().default('postgres://lab:lab@localhost:5432/shop'),
  MONGO_URL: z.string().default('mongodb://localhost:27017'),
  MONGO_DB: z.string().default('shop_audit'),
  RABBITMQ_URL: z.string().default('amqp://lab:lab@localhost:5672'),
  PAYMENT_GATEWAY_URL: z.string().url().default('http://localhost:8080'),
  PAYMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(2000),
  TOKEN_SECRET: z.string().min(16).default('local-only-token-secret-change-me'),
  LAB_USER_PASSWORD: z.string().min(1).default('lab-password'),
  STOREFRONT_DIR: z.string().optional(),
  ENABLE_TEST_ENDPOINTS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return schema.parse(env);
}
