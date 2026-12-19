import { buildApp } from './app.js';
import { HttpPaymentGateway } from './clients/payment-gateway.js';
import { loadConfig } from './config.js';
import { TokenService } from './domain/auth.js';
import { OrderService } from './domain/order-service.js';
import { MongoEventStore } from './db/mongo.js';
import { PostgresStore } from './db/postgres.js';
import { RabbitPublisher } from './messaging/rabbitmq.js';

const config = loadConfig();
const postgres = new PostgresStore(config.DATABASE_URL);
await postgres.migrate();
const eventStore = await MongoEventStore.connect(config.MONGO_URL, config.MONGO_DB);
const publisher = await RabbitPublisher.connect(config.RABBITMQ_URL);

const app = await buildApp({
  products: postgres,
  orders: postgres,
  eventStore,
  tokens: new TokenService(config.TOKEN_SECRET, config.LAB_USER_PASSWORD),
  healthChecks: [postgres, eventStore, publisher],
  logLevel: config.LOG_LEVEL,
  storefrontDir: config.STOREFRONT_DIR,
  orderService: new OrderService(
    postgres,
    postgres,
    new HttpPaymentGateway(config.PAYMENT_GATEWAY_URL, config.PAYMENT_TIMEOUT_MS),
    publisher,
    { warn: (obj, msg) => app.log.warn(obj, msg) },
  ),
  testControls: config.ENABLE_TEST_ENDPOINTS
    ? {
        reset: async () => {
          await postgres.reset();
          await eventStore.reset();
        },
        setStock: (id, stock) => postgres.setStock(id, stock),
      }
    : undefined,
});

const shutdown = async () => {
  await app.close();
  await Promise.allSettled([postgres.close(), eventStore.close(), publisher.close()]);
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

await app.listen({ port: config.PORT, host: config.HOST });
