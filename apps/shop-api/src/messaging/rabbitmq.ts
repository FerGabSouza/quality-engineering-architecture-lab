import amqp from 'amqplib';
import type { EventPublisher, HealthCheck, OrderEvent } from '../domain/types.js';

export const ORDERS_EXCHANGE = 'orders';
export const AUDIT_QUEUE = 'orders.audit';
export const DEAD_LETTER_EXCHANGE = 'orders.dlx';
export const DEAD_LETTER_QUEUE = 'orders.audit.dlq';

/** Declares the topology shared by publisher and worker; declarations are idempotent. */
export async function assertTopology(channel: amqp.Channel): Promise<void> {
  await channel.assertExchange(ORDERS_EXCHANGE, 'topic', { durable: true });
  await channel.assertExchange(DEAD_LETTER_EXCHANGE, 'fanout', { durable: true });
  await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
  await channel.bindQueue(DEAD_LETTER_QUEUE, DEAD_LETTER_EXCHANGE, '');
  await channel.assertQueue(AUDIT_QUEUE, {
    durable: true,
    deadLetterExchange: DEAD_LETTER_EXCHANGE,
  });
  await channel.bindQueue(AUDIT_QUEUE, ORDERS_EXCHANGE, 'order.*');
}

export class RabbitPublisher implements EventPublisher, HealthCheck {
  readonly name = 'rabbitmq';

  private constructor(
    private readonly connection: amqp.ChannelModel,
    private readonly channel: amqp.ConfirmChannel,
  ) {}

  static async connect(url: string): Promise<RabbitPublisher> {
    const connection = await amqp.connect(url);
    const channel = await connection.createConfirmChannel();
    await assertTopology(channel);
    return new RabbitPublisher(connection, channel);
  }

  async publish(event: OrderEvent): Promise<void> {
    const routingKey = `order.${event.type.toLowerCase().replace(/^order_/, '')}`;
    this.channel.publish(ORDERS_EXCHANGE, routingKey, Buffer.from(JSON.stringify(event)), {
      contentType: 'application/json',
      persistent: true,
      messageId: `${event.orderId}:${event.type}`,
    });
    await this.channel.waitForConfirms();
  }

  async check(): Promise<void> {
    await this.channel.checkExchange(ORDERS_EXCHANGE);
  }

  async close(): Promise<void> {
    await this.connection.close();
  }
}
