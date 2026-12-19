"""Persistence rules verified at the database level, below the API."""

import uuid

import allure
import psycopg
import pytest
from pymongo.errors import DuplicateKeyError

pytestmark = [pytest.mark.database, allure.feature("Database")]


@pytest.mark.smoke
def test_confirmed_order_is_persisted_with_consistent_totals(shop, pg):
    order = shop.place_order(product_id=2, quantity=3).json()

    row = pg.execute(
        "SELECT subtotal_cents, discount_cents, shipping_cents, total_cents FROM orders WHERE id = %s", (order["id"],)
    ).fetchone()
    lines = pg.execute(
        "SELECT sum(quantity * unit_price_cents) FROM order_items WHERE order_id = %s", (order["id"],)
    ).fetchone()

    subtotal, discount, shipping, total = row
    assert subtotal == lines[0] == 14970
    assert total == subtotal - discount + shipping


def test_declined_payment_leaves_no_order_rows(shop, pg):
    before = pg.execute("SELECT count(*) FROM orders").fetchone()[0]
    assert shop.place_order(card="4000000000000002").status_code == 402
    assert pg.execute("SELECT count(*) FROM orders").fetchone()[0] == before


@pytest.mark.parametrize(
    ("statement", "violated"),
    [
        ("UPDATE products SET stock = -1 WHERE id = 1", "products_stock_check"),
        ("UPDATE products SET price_cents = 0 WHERE id = 1", "products_price_cents_check"),
        (
            "INSERT INTO products (sku, name, category, price_cents, stock) VALUES ('BKP-001', 'dup', 'outdoor', 1, 1)",
            "products_sku_key",
        ),
    ],
    ids=["negative stock", "zero price", "duplicate sku"],
)
def test_schema_constraints_reject_invalid_product_data(pg, statement, violated):
    with pytest.raises(psycopg.errors.IntegrityError) as error:
        pg.execute(statement)
    assert error.value.diag.constraint_name == violated


def test_order_items_cannot_reference_missing_orders(pg):
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        pg.execute(
            "INSERT INTO order_items (order_id, product_id, name, quantity, unit_price_cents) "
            "VALUES (%s, 1, 'x', 1, 1)",
            (str(uuid.uuid4()),),
        )


def test_audit_events_are_unique_per_order_and_type(mongo):
    order_id = str(uuid.uuid4())
    event = {"orderId": order_id, "type": "ORDER_CONFIRMED", "occurredAt": "2026-01-01T00:00:00Z", "payload": {}}
    mongo.order_events.insert_one(dict(event))
    try:
        with pytest.raises(DuplicateKeyError):
            mongo.order_events.insert_one(dict(event))
    finally:
        mongo.order_events.delete_many({"orderId": order_id})
