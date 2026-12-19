import { describe, expect, it } from 'vitest';
import {
  BULK_DISCOUNT_MIN_UNITS,
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  calculateTotals,
} from '../src/domain/pricing.js';

describe('calculateTotals', () => {
  it.each([
    {
      label: 'one cent below threshold',
      subtotal: FREE_SHIPPING_THRESHOLD_CENTS - 1,
      shipping: FLAT_SHIPPING_CENTS,
    },
    { label: 'exactly at threshold', subtotal: FREE_SHIPPING_THRESHOLD_CENTS, shipping: 0 },
    { label: 'above threshold', subtotal: FREE_SHIPPING_THRESHOLD_CENTS + 1, shipping: 0 },
  ])('charges shipping $shipping when subtotal is $label', ({ subtotal, shipping }) => {
    const totals = calculateTotals([{ productId: 1, quantity: 1, unitPriceCents: subtotal }]);
    expect(totals.shippingCents).toBe(shipping);
    expect(totals.totalCents).toBe(subtotal + shipping);
  });

  it.each([
    { units: BULK_DISCOUNT_MIN_UNITS - 1, discount: 0 },
    { units: BULK_DISCOUNT_MIN_UNITS, discount: 150 },
  ])('applies bulk discount of $discount cents for $units units', ({ units, discount }) => {
    const totals = calculateTotals([{ productId: 6, quantity: units, unitPriceCents: 300 }]);
    expect(totals.discountCents).toBe(discount);
  });

  it('evaluates free shipping after the discount is applied', () => {
    // 10 x 1000 = 10000 subtotal, minus 5% = 9500, which is below the threshold.
    const totals = calculateTotals([{ productId: 1, quantity: 10, unitPriceCents: 1000 }]);
    expect(totals).toEqual({
      subtotalCents: 10000,
      discountCents: 500,
      shippingCents: FLAT_SHIPPING_CENTS,
      totalCents: 9500 + FLAT_SHIPPING_CENTS,
    });
  });
});
