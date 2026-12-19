import { writeFile } from 'node:fs/promises';
import amqp from 'amqplib';
import { loadConfig } from './config.js';
import { MongoEventStore } from './db/mongo.js';
import type { OrderEvent } from './domain/types.js';
import { AUDIT_QUEUE, assertTopology } from './messaging/rabbitmq.js';

/**
 * Consumes order events and writes the audit trail to MongoDB.
 * Malformed messages are rejected without requeue and land in the dead-letter queue.
 */
const config = loadConfig();
const log = (level: string, msg: string, extra: object = {}) =>
  console.log(
    JSON.stringify({ level, time: new Date().toISOString(), service: 'worker', msg, ...extra }),
  );

const store = await MongoEventStore.connect(config.MONGO_URL, config.MONGO_DB);
const connection = await amqp.connect(config.RABBITMQ_URL);
// The container restarts the worker; exiting is simpler and safer than resuming a half-open consumer.
connection.on('close', () => {
  log('error', 'broker connection closed, exiting');
  process.exit(1);
});
const channel = await connection.createChannel();
await assertTopology(channel);
await channel.prefetch(10);

function isOrderEvent(value: unknown): value is OrderEvent {
  const event = value as OrderEvent;
  return (
    typeof event?.orderId === 'string' &&
    typeof event.type === 'string' &&
    typeof event.occurredAt === 'string'
  );
}

await channel.consume(AUDIT_QUEUE, async (message) => {
  if (!message) return;
  let event: unknown;
  try {
    event = JSON.parse(message.content.toString());
  } catch {
    event = undefined;
  }
  if (!isOrderEvent(event)) {
    log('warn', 'rejecting malformed message', { messageId: message.properties.messageId });
    channel.nack(message, false, false);
    return;
  }
  try {
    await store.append(event);
    await store.append({
      orderId: event.orderId,
      type: 'CUSTOMER_NOTIFIED',
      occurredAt: new Date().toISOString(),
      payload: { channel: 'email' },
    });
    channel.ack(message);
    log('info', 'order event stored', { orderId: event.orderId, type: event.type });
  } catch (error) {
    log('error', 'failed to store event, requeueing', { error: String(error) });
    channel.nack(message, false, true);
  }
});

log('info', 'worker started', { queue: AUDIT_QUEUE });

// Liveness for the container health check: the heartbeat only advances while the broker answers.
const HEARTBEAT_FILE = process.env.WORKER_HEARTBEAT_FILE ?? '/tmp/worker-heartbeat';
const beat = async () => {
  try {
    await channel.checkQueue(AUDIT_QUEUE);
    await writeFile(HEARTBEAT_FILE, new Date().toISOString());
  } catch (error) {
    log('warn', 'heartbeat failed', { error: String(error) });
  }
};
await beat();
const heartbeat = setInterval(beat, 5000);

const shutdown = async () => {
  clearInterval(heartbeat);
  await connection.close();
  await store.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
