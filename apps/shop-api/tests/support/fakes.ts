import { problems } from '../../src/domain/errors.js';
import type {
  EventPublisher,
  EventStore,
  Order,
  OrderEvent,
  OrderRepository,
  PaymentGateway,
  Product,
  ProductRepository,
} from '../../src/domain/types.js';
import { SEED_PRODUCTS } from '../../src/db/seed.js';

export class InMemoryStore implements ProductRepository, OrderRepository {
  products: Product[] = SEED_PRODUCTS.map((product, index) => ({ ...product, id: index + 1 }));
  orders = new Map<string, Order>();

  async list(category?: string) {
    return this.products.filter((product) => !category || product.category === category);
  }
  async findById(id: number) {
    return this.products.find((product) => product.id === id);
  }
  async create(order: Order) {
    for (const item of order.items) {
      const product = this.products.find((candidate) => candidate.id === item.productId);
      if (!product || product.stock < item.quantity) throw problems.outOfStock(item.productId);
    }
    for (const item of order.items) {
      this.products.find((candidate) => candidate.id === item.productId)!.stock -= item.quantity;
    }
    this.orders.set(order.id, order);
    return order;
  }
  async findOrder(id: string) {
    return this.orders.get(id);
  }
}

/** Stub whose behaviour is chosen per test; records calls for verification. */
export class StubPaymentGateway implements PaymentGateway {
  calls: { orderId: string; amountCents: number; cardNumber: string }[] = [];
  behaviour: () => Promise<{ paymentId: string }> = async () => ({ paymentId: 'pay_test_1' });

  async charge(request: { orderId: string; amountCents: number; cardNumber: string }) {
    this.calls.push(request);
    return this.behaviour();
  }
}

export class RecordingPublisher implements EventPublisher {
  published: OrderEvent[] = [];
  failWith?: Error;
  async publish(event: OrderEvent) {
    if (this.failWith) throw this.failWith;
    this.published.push(event);
  }
}

export class InMemoryEventStore implements EventStore {
  events: OrderEvent[] = [];
  async append(event: OrderEvent) {
    this.events.push(event);
  }
  async listByOrder(orderId: string) {
    return this.events.filter((event) => event.orderId === orderId);
  }
}
