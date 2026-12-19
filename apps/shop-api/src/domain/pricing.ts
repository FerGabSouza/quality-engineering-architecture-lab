export interface PricedLine {
  productId: number;
  quantity: number;
  unitPriceCents: number;
}

export interface OrderTotals {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 10_000;
export const FLAT_SHIPPING_CENTS = 990;
export const BULK_DISCOUNT_MIN_UNITS = 10;
export const BULK_DISCOUNT_PERCENT = 5;

/**
 * Pricing rules kept deliberately small but with real boundaries
 * (free-shipping threshold, bulk discount) so boundary-value tests are meaningful.
 */
export function calculateTotals(lines: PricedLine[]): OrderTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const discountCents =
    units >= BULK_DISCOUNT_MIN_UNITS
      ? Math.round((subtotalCents * BULK_DISCOUNT_PERCENT) / 100)
      : 0;
  const discounted = subtotalCents - discountCents;
  const shippingCents = discounted >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  return { subtotalCents, discountCents, shippingCents, totalCents: discounted + shippingCents };
}
