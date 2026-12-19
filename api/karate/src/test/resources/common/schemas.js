function fn() {
  return {
    product: {
      id: '#number? _ > 0',
      sku: '#regex [A-Z]{3}-\\d{3}',
      name: '#string',
      category: '#regex (outdoor|electronics)',
      priceCents: '#number? _ > 0',
      stock: '#number? _ >= 0',
    },
    problem: {
      type: '#regex https://lab\\.local/problems/.+',
      title: '#string',
      status: '#number',
      instance: '##string',
    },
  };
}
