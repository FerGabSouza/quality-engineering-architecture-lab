import { createApiClient } from './api-client.js';
import { Cart, formatBRL } from './cart.js';
import { messageFor } from './messages.js';

export function mountStorefront(root = document, api = createApiClient()) {
  const $ = (selector) => root.querySelector(selector);
  const cart = new Cart();
  let products = [];

  const show = (view) => {
    for (const id of ['login-view', 'shop-view', 'confirmation-view']) {
      $(`#${id}`).hidden = id !== view;
    }
  };

  function renderCart() {
    $('#cart-count').textContent = String(cart.count);
    $('#cart-subtotal').textContent = formatBRL(cart.subtotalCents);
    $('#cart-lines').replaceChildren(
      ...cart.lines.map((line) => {
        const li = root.createElement('li');
        li.textContent = `${line.quantity} × ${line.product.name}`;
        li.dataset.productId = line.product.id;
        return li;
      }),
    );
  }

  function renderProducts() {
    $('#product-list').replaceChildren(
      ...products.map((product) => {
        const li = root.createElement('li');
        li.dataset.test = `product-${product.sku}`;
        const label = root.createElement('span');
        label.textContent = `${product.name} — ${formatBRL(product.priceCents)}`;
        const button = root.createElement('button');
        button.type = 'button';
        button.textContent = product.stock > 0 ? 'Add to cart' : 'Sold out';
        button.disabled = product.stock <= 0;
        // The accessible name starts with the visible text (WCAG 2.5.3 Label in Name).
        button.setAttribute('aria-label', `${button.textContent}: ${product.name}`);
        button.addEventListener('click', () => {
          try {
            cart.add(product);
            $('#checkout-error').textContent = '';
          } catch (error) {
            $('#checkout-error').textContent = error.message;
          }
          renderCart();
        });
        li.append(label, button);
        return li;
      }),
    );
  }

  async function loadProducts() {
    products = await api.listProducts($('#category-filter').value || undefined);
    renderProducts();
  }

  $('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = $('#username').value.trim();
    try {
      await api.login(username, $('#password').value);
      $('#login-error').textContent = '';
      $('#session-user').textContent = username;
      $('#session').hidden = false;
      show('shop-view');
      await loadProducts();
    } catch (error) {
      $('#login-error').textContent = messageFor(error);
    }
  });

  $('#category-filter').addEventListener('change', loadProducts);

  $('#checkout-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (cart.count === 0) {
      $('#checkout-error').textContent = 'Your cart is empty.';
      return;
    }
    const button = $('[data-test="checkout-button"]');
    button.disabled = true;
    try {
      const order = await api.placeOrder(
        cart.toOrderItems(),
        $('#card-number').value.replace(/\s/g, ''),
      );
      $('#order-id').textContent = order.id;
      $('#order-shipping').textContent =
        order.shippingCents === 0 ? 'Free' : formatBRL(order.shippingCents);
      $('#order-total').textContent = formatBRL(order.totalCents);
      cart.clear();
      renderCart();
      show('confirmation-view');
    } catch (error) {
      $('#checkout-error').textContent = messageFor(error);
    } finally {
      button.disabled = false;
    }
  });

  $('#continue-shopping').addEventListener('click', async () => {
    show('shop-view');
    await loadProducts();
  });

  $('#logout').addEventListener('click', () => {
    api.setToken(undefined);
    cart.clear();
    renderCart();
    $('#session').hidden = true;
    show('login-view');
  });

  return { cart };
}

if (typeof window !== 'undefined' && !window.__STOREFRONT_TEST__) {
  mountStorefront();
}
