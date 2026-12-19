export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  priceCents: number;
  stock: number;
}

export type OrderStatus = 'CONFIRMED';

export interface OrderLine {
  productId: number;
  name: string;
  quantity: number;
  unitPriceCents: number;
}

export interface Order {
  id: string;
  customer: string;
  status: OrderStatus;
  items: OrderLine[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  paymentId: string;
  createdAt: string;
}

export interface OrderEvent {
  orderId: string;
  type: string;
  occurredAt: string;
  payload: Record<string, unknown>;
}

export interface ProductRepository {
  list(category?: string): Promise<Product[]>;
  findById(id: number): Promise<Product | undefined>;
}

export interface OrderRepository {
  /** Reserves stock and persists the order atomically; throws out-of-stock otherwise. */
  create(order: Order): Promise<Order>;
  findOrder(id: string): Promise<Order | undefined>;
}

export interface PaymentGateway {
  charge(request: {
    orderId: string;
    amountCents: number;
    cardNumber: string;
  }): Promise<{ paymentId: string }>;
}

export interface EventPublisher {
  publish(event: OrderEvent): Promise<void>;
}

export interface EventStore {
  append(event: OrderEvent): Promise<void>;
  listByOrder(orderId: string): Promise<OrderEvent[]>;
}

export interface HealthCheck {
  name: string;
  check(): Promise<void>;
}
