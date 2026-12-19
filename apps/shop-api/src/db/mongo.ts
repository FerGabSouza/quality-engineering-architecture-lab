import { MongoClient, type Collection } from 'mongodb';
import type { EventStore, HealthCheck, OrderEvent } from '../domain/types.js';

export class MongoEventStore implements EventStore, HealthCheck {
  readonly name = 'mongodb';

  private constructor(
    private readonly client: MongoClient,
    private readonly events: Collection<OrderEvent>,
  ) {}

  static async connect(url: string, dbName: string): Promise<MongoEventStore> {
    const client = new MongoClient(url, { serverSelectionTimeoutMS: 3000 });
    await client.connect();
    const events = client.db(dbName).collection<OrderEvent>('order_events');
    // Unique index makes the consumer idempotent under at-least-once delivery.
    await events.createIndex({ orderId: 1, type: 1 }, { unique: true });
    return new MongoEventStore(client, events);
  }

  async append(event: OrderEvent): Promise<void> {
    await this.events.updateOne(
      { orderId: event.orderId, type: event.type },
      { $setOnInsert: event },
      { upsert: true },
    );
  }

  async listByOrder(orderId: string): Promise<OrderEvent[]> {
    return this.events
      .find({ orderId }, { projection: { _id: 0 } })
      .sort({ occurredAt: 1 })
      .toArray();
  }

  async reset(): Promise<void> {
    await this.events.deleteMany({});
  }

  async check(): Promise<void> {
    await this.client.db('admin').command({ ping: 1 });
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}
