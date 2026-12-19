import { randomUUID } from 'node:crypto';
import { problems } from './errors.js';
import { calculateTotals } from './pricing.js';
import type {
  EventPublisher,
  Order,
  OrderRepository,
  PaymentGateway,
  ProductRepository,
} from './types.js';

export interface PlaceOrderCommand {
  customer: string;
  items: { productId: number; quantity: number }[];
  cardNumber: string;
}

export interface Logger {
  warn(obj: object, msg: string): void;
}

export class OrderService {
  constructor(
    private readonly products: ProductRepository,
    private readonly orders: OrderRepository,
    private readonly payments: PaymentGateway,
    private readonly events: EventPublisher,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly ids: () => string = randomUUID,
  ) {}

  async place(command: PlaceOrderCommand): Promise<Order> {
    const lines = await Promise.all(
      mergeDuplicates(command.items).map(async (item) => {
        const product = await this.products.findById(item.productId);
        if (!product) {
          throw problems.validation(`Unknown product ${item.productId}`, {
            productId: item.productId,
          });
        }
        if (product.stock < item.quantity) {
          throw problems.outOfStock(product.id);
        }
        return {
          productId: product.id,
          name: product.name,
          quantity: item.quantity,
          unitPriceCents: product.priceCents,
        };
      }),
    );

    const totals = calculateTotals(lines);
    const orderId = this.ids();
    const { paymentId } = await this.payments.charge({
      orderId,
      amountCents: totals.totalCents,
      cardNumber: command.cardNumber,
    });

    const order = await this.orders.create({
      id: orderId,
      customer: command.customer,
      status: 'CONFIRMED',
      items: lines,
      ...totals,
      paymentId,
      createdAt: this.clock().toISOString(),
    });

    // The order is already committed; a broker outage must not fail the checkout.
    // The gap is visible in the audit trail and covered by the messaging failure tests.
    try {
      await this.events.publish({
        orderId: order.id,
        type: 'ORDER_CONFIRMED',
        occurredAt: order.createdAt,
        payload: { customer: order.customer, totalCents: order.totalCents },
      });
    } catch (error) {
      this.logger.warn({ err: error, orderId: order.id }, 'order event not published');
    }
    return order;
  }
}

function mergeDuplicates(items: PlaceOrderCommand['items']): PlaceOrderCommand['items'] {
  const merged = new Map<number, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}
