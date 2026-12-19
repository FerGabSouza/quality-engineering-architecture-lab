import pg from 'pg';
import { problems } from '../domain/errors.js';
import type {
  HealthCheck,
  Order,
  OrderRepository,
  Product,
  ProductRepository,
} from '../domain/types.js';
import { SEED_PRODUCTS } from './seed.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  stock INTEGER NOT NULL CHECK (stock >= 0)
);
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  customer TEXT NOT NULL,
  status TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  payment_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id)
);`;

interface ProductRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  price_cents: number;
  stock: number;
}

const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  sku: row.sku,
  name: row.name,
  category: row.category,
  priceCents: row.price_cents,
  stock: row.stock,
});

export class PostgresStore implements ProductRepository, OrderRepository, HealthCheck {
  readonly name = 'postgres';
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, max: 20, connectionTimeoutMillis: 3000 });
  }

  async migrate(): Promise<void> {
    await this.pool.query(SCHEMA);
    const { rows } = await this.pool.query<{ count: string }>('SELECT count(*) FROM products');
    if (Number(rows[0].count) === 0) {
      await this.seed();
    }
  }

  /** Restores the canonical dataset. Exposed only through test endpoints. */
  async reset(): Promise<void> {
    await this.pool.query('TRUNCATE order_items, orders, products RESTART IDENTITY CASCADE');
    await this.seed();
  }

  async setStock(productId: number, stock: number): Promise<void> {
    await this.pool.query('UPDATE products SET stock = $2 WHERE id = $1', [productId, stock]);
  }

  async check(): Promise<void> {
    await this.pool.query('SELECT 1');
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async list(category?: string): Promise<Product[]> {
    const { rows } = category
      ? await this.pool.query<ProductRow>(
          'SELECT * FROM products WHERE category = $1 ORDER BY id',
          [category],
        )
      : await this.pool.query<ProductRow>('SELECT * FROM products ORDER BY id');
    return rows.map(toProduct);
  }

  async findById(id: number): Promise<Product | undefined> {
    const { rows } = await this.pool.query<ProductRow>('SELECT * FROM products WHERE id = $1', [
      id,
    ]);
    return rows[0] ? toProduct(rows[0]) : undefined;
  }

  async create(order: Order): Promise<Order> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const item of order.items) {
        // Conditional update avoids overselling under concurrent checkouts.
        const result = await client.query(
          'UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2',
          [item.productId, item.quantity],
        );
        if (result.rowCount !== 1) {
          throw problems.outOfStock(item.productId);
        }
      }
      await client.query(
        `INSERT INTO orders (id, customer, status, subtotal_cents, discount_cents, shipping_cents, total_cents, payment_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          order.id,
          order.customer,
          order.status,
          order.subtotalCents,
          order.discountCents,
          order.shippingCents,
          order.totalCents,
          order.paymentId,
          order.createdAt,
        ],
      );
      for (const item of order.items) {
        await client.query(
          'INSERT INTO order_items (order_id, product_id, name, quantity, unit_price_cents) VALUES ($1, $2, $3, $4, $5)',
          [order.id, item.productId, item.name, item.quantity, item.unitPriceCents],
        );
      }
      await client.query('COMMIT');
      return order;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findOrder(id: string): Promise<Order | undefined> {
    const { rows } = await this.pool.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (!rows[0]) return undefined;
    const items = await this.pool.query(
      'SELECT * FROM order_items WHERE order_id = $1 ORDER BY product_id',
      [id],
    );
    const row = rows[0];
    return {
      id: row.id,
      customer: row.customer,
      status: row.status,
      subtotalCents: row.subtotal_cents,
      discountCents: row.discount_cents,
      shippingCents: row.shipping_cents,
      totalCents: row.total_cents,
      paymentId: row.payment_id,
      createdAt: new Date(row.created_at).toISOString(),
      items: items.rows.map((item) => ({
        productId: item.product_id,
        name: item.name,
        quantity: item.quantity,
        unitPriceCents: item.unit_price_cents,
      })),
    };
  }

  private async seed(): Promise<void> {
    for (const product of SEED_PRODUCTS) {
      await this.pool.query(
        'INSERT INTO products (sku, name, category, price_cents, stock) VALUES ($1, $2, $3, $4, $5)',
        [product.sku, product.name, product.category, product.priceCents, product.stock],
      );
    }
  }
}
