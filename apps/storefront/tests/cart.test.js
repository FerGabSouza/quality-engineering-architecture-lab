import { describe, expect, it } from 'vitest';
import { Cart, formatBRL } from '../src/cart.js';

const backpack = { id: 1, name: 'Backpack', priceCents: 18990, stock: 2 };
const mug = { id: 8, name: 'Mug', priceCents: 2490, stock: 0 };

describe('Cart', () => {
  it('accumulates quantities and subtotal per product', () => {
    const cart = new Cart();
    cart.add(backpack);
    cart.add(backpack);
    expect(cart.count).toBe(2);
    expect(cart.subtotalCents).toBe(37980);
    expect(cart.toOrderItems()).toEqual([{ productId: 1, quantity: 2 }]);
  });

  it('refuses to exceed available stock', () => {
    const cart = new Cart();
    cart.add(backpack, 2);
    expect(() => cart.add(backpack)).toThrow('Only 2 units');
  });

  it('refuses sold-out products', () => {
    expect(() => new Cart().add(mug)).toThrow('out of stock');
  });

  it.each([
    [0, 'R$\u00a00,00'],
    [990, 'R$\u00a09,90'],
    [123456, 'R$\u00a01.234,56'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatBRL(cents)).toBe(expected);
  });
});
