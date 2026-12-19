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

/**
 * Publisher with lazy reconnection. A broker restart closes the channel; the next
 * publish or health check opens a new one instead of failing forever.
 */
export class RabbitPublisher implements EventPublisher, HealthCheck {
  readonly name = 'rabbitmq';
  private connection?: amqp.ChannelModel;
  private channel?: amqp.ConfirmChannel;
  private connecting?: Promise<amqp.ConfirmChannel>;

  private constructor(private readonly url: string) {}

  static async connect(url: string): Promise<RabbitPublisher> {
    const publisher = new RabbitPublisher(url);
    await publisher.ensureChannel();
    return publisher;
  }

  private ensureChannel(): Promise<amqp.ConfirmChannel> {
    if (this.channel) return Promise.resolve(this.channel);
    this.connecting ??= (async () => {
      try {
        const connection = await amqp.connect(this.url);
        const reset = () => {
          this.connection = undefined;
          this.channel = undefined;
        };
        connection.on('close', reset);
        connection.on('error', reset);
        const channel = await connection.createConfirmChannel();
        channel.on('close', reset);
        await assertTopology(channel);
        this.connection = connection;
        this.channel = channel;
        return channel;
      } finally {
        this.connecting = undefined;
      }
    })();
    return this.connecting;
  }

  async publish(event: OrderEvent): Promise<void> {
    const channel = await this.ensureChannel();
    const routingKey = `order.${event.type.toLowerCase().replace(/^order_/, '')}`;
    channel.publish(ORDERS_EXCHANGE, routingKey, Buffer.from(JSON.stringify(event)), {
      contentType: 'application/json',
      persistent: true,
      messageId: `${event.orderId}:${event.type}`,
    });
    await channel.waitForConfirms();
  }

  async check(): Promise<void> {
    const channel = await this.ensureChannel();
    await channel.checkExchange(ORDERS_EXCHANGE);
  }

  async close(): Promise<void> {
    await this.connection?.close();
  }
}
