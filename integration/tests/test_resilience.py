"""Behaviour while infrastructure is unavailable. Stops real containers (CHAOS=1)."""

import allure
import pytest

from lab_integration.waiting import eventually

pytestmark = [pytest.mark.chaos, allure.feature("Resilience")]


def test_orders_placed_while_worker_is_down_are_processed_after_recovery(compose, shop, mongo):
    compose.stop("shop-worker")

    order_id = shop.place_order().json()["id"]
    assert mongo.order_events.count_documents({"orderId": order_id}) == 0

    compose.start("shop-worker")
    eventually(lambda: _assert_count(mongo, order_id, 2), timeout=30)


def test_health_reports_degraded_when_mongodb_is_down(compose, shop):
    compose.stop("mongo")
    eventually(lambda: _assert_degraded(shop, "mongodb"), timeout=20)
    compose.start("mongo")
    eventually(lambda: _assert_up(shop), timeout=60)


def test_checkout_still_succeeds_when_the_broker_is_down(compose, shop):
    """Orders are committed before publishing; a broker outage must not fail the checkout."""
    compose.stop("rabbitmq")
    try:
        response = shop.place_order()
        assert response.status_code == 201
    finally:
        compose.start("rabbitmq")


def test_api_and_worker_recover_after_a_broker_restart(compose, shop, mongo):
    """Regression test: the publisher used to keep a dead channel after RabbitMQ restarted."""
    compose.stop("rabbitmq")
    compose.start("rabbitmq")

    eventually(lambda: _assert_up(shop), timeout=60)

    def order_is_audited():
        order_id = shop.place_order().json()["id"]
        eventually(lambda: _assert_count(mongo, order_id, 2), timeout=10)

    eventually(order_is_audited, timeout=60, interval=2)


def _assert_count(mongo, order_id, expected):
    assert mongo.order_events.count_documents({"orderId": order_id}) == expected


def _assert_degraded(shop, dependency):
    response = shop.health()
    assert response.status_code == 503
    assert response.json()["checks"][dependency] == "down"


def _assert_up(shop):
    assert shop.health().status_code == 200
