"""RabbitMQ topology and worker behaviour: delivery, idempotency and dead-lettering."""

import json
import uuid

import allure
import pika
import pytest
import requests

from lab_integration.settings import SETTINGS
from lab_integration.waiting import eventually

pytestmark = [pytest.mark.messaging, allure.feature("Messaging")]

EXCHANGE = "orders"
DLQ = "orders.audit.dlq"


def publish(channel, body: bytes, routing_key: str = "order.confirmed") -> None:
    channel.basic_publish(
        EXCHANGE,
        routing_key,
        body,
        pika.BasicProperties(content_type="application/json", delivery_mode=2, message_id=str(uuid.uuid4())),
    )


def queue_info(name: str) -> dict:
    response = requests.get(
        f"{SETTINGS.rabbit_api}/queues/%2F/{name}", auth=(SETTINGS.rabbit_user, SETTINGS.rabbit_password), timeout=5
    )
    response.raise_for_status()
    return response.json()


@pytest.mark.smoke
def test_order_flows_from_api_to_mongo_through_the_broker(shop, mongo):
    order_id = shop.place_order().json()["id"]

    def stored():
        types = {doc["type"] for doc in mongo.order_events.find({"orderId": order_id})}
        assert types == {"ORDER_CONFIRMED", "CUSTOMER_NOTIFIED"}

    eventually(stored)


def test_redelivered_event_is_stored_once(rabbit_channel, mongo):
    order_id = str(uuid.uuid4())
    event = json.dumps(
        {"orderId": order_id, "type": "ORDER_CONFIRMED", "occurredAt": "2026-01-01T00:00:00Z", "payload": {}}
    ).encode()

    publish(rabbit_channel, event)
    publish(rabbit_channel, event)

    def processed_once():
        assert mongo.order_events.count_documents({"orderId": order_id, "type": "ORDER_CONFIRMED"}) == 1
        assert mongo.order_events.count_documents({"orderId": order_id, "type": "CUSTOMER_NOTIFIED"}) == 1

    eventually(processed_once)
    mongo.order_events.delete_many({"orderId": order_id})


@pytest.mark.parametrize(
    "body",
    [b"not json", b'{"orderId": 42}', b"{}"],
    ids=["not json", "wrong types", "empty object"],
)
def test_malformed_messages_are_dead_lettered(rabbit_channel, body):
    marker = str(uuid.uuid4()).encode()
    payload = body if body != b"{}" else b'{"marker": "' + marker + b'"}'
    before = queue_info(DLQ)["messages"]

    publish(rabbit_channel, payload)

    eventually(lambda: _assert_equal(queue_info(DLQ)["messages"], before + 1), timeout=15)


def test_topology_declares_dead_letter_routing():
    audit = queue_info("orders.audit")
    assert audit["durable"] is True
    assert audit["arguments"]["x-dead-letter-exchange"] == "orders.dlx"


def _assert_equal(actual, expected):
    assert actual == expected, f"expected {expected}, got {actual}"
