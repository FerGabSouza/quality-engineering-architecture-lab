import type { Product } from '../domain/types.js';

export const SEED_PRODUCTS: Omit<Product, 'id'>[] = [
  { sku: 'BKP-001', name: 'Trail Backpack 30L', category: 'outdoor', priceCents: 18990, stock: 25 },
  {
    sku: 'BTL-002',
    name: 'Insulated Bottle 750ml',
    category: 'outdoor',
    priceCents: 4990,
    stock: 100,
  },
  { sku: 'LMP-003', name: 'Headlamp 400lm', category: 'outdoor', priceCents: 7990, stock: 40 },
  {
    sku: 'KBD-004',
    name: 'Mechanical Keyboard',
    category: 'electronics',
    priceCents: 39990,
    stock: 10,
  },
  { sku: 'MSE-005', name: 'Wireless Mouse', category: 'electronics', priceCents: 12990, stock: 30 },
  { sku: 'CBL-006', name: 'USB-C Cable 2m', category: 'electronics', priceCents: 2990, stock: 500 },
  {
    sku: 'NFC-007',
    name: 'NTAG215 Sticker Pack',
    category: 'electronics',
    priceCents: 3490,
    stock: 200,
  },
  { sku: 'MUG-008', name: 'Enamel Camping Mug', category: 'outdoor', priceCents: 2490, stock: 0 },
];
