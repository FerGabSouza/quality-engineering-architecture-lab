"""Minimal shop API client for arranging state in integration tests."""

from __future__ import annotations

import uuid

import requests

from .settings import SETTINGS


class Shop:
    def __init__(self, base_url: str = SETTINGS.shop_url) -> None:
        self.base_url = base_url
        self.http = requests.Session()
        self.http.headers["x-request-id"] = f"pytest-{uuid.uuid4()}"

    def login(self, username: str = "standard_user") -> Shop:
        response = self.http.post(
            f"{self.base_url}/auth/token",
            json={"username": username, "password": SETTINGS.lab_password},
            timeout=5,
        )
        response.raise_for_status()
        self.http.headers["authorization"] = f"Bearer {response.json()['accessToken']}"
        return self

    def place_order(self, product_id: int = 6, quantity: int = 1, card: str = "4111111111111111"):
        return self.http.post(
            f"{self.base_url}/orders",
            json={"items": [{"productId": product_id, "quantity": quantity}], "payment": {"cardNumber": card}},
            timeout=10,
        )

    def events(self, order_id: str):
        return self.http.get(f"{self.base_url}/orders/{order_id}/events", timeout=5)

    def health(self):
        return self.http.get(f"{self.base_url}/health", timeout=5)
