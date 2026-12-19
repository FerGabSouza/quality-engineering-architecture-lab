export class Cart {
  #lines = new Map();

  add(product, quantity = 1) {
    if (product.stock <= 0) throw new Error(`${product.name} is out of stock`);
    const current = this.#lines.get(product.id);
    const next = (current?.quantity ?? 0) + quantity;
    if (next > product.stock)
      throw new Error(`Only ${product.stock} units of ${product.name} available`);
    this.#lines.set(product.id, { product, quantity: next });
  }

  remove(productId) {
    this.#lines.delete(productId);
  }

  clear() {
    this.#lines.clear();
  }

  get lines() {
    return [...this.#lines.values()];
  }

  get count() {
    return this.lines.reduce((sum, line) => sum + line.quantity, 0);
  }

  get subtotalCents() {
    return this.lines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0);
  }

  toOrderItems() {
    return this.lines.map((line) => ({ productId: line.product.id, quantity: line.quantity }));
  }
}

export function formatBRL(cents) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}
