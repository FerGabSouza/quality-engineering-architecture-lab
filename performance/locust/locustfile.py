"""Locust model of the same journey as k6 and JMeter, used to compare tools on one SUT.

Run headless:  locust -f locustfile.py --headless --host http://localhost:3000 \
               --csv results/locust --html results/locust.html
"""

import os
import random

from locust import HttpUser, LoadTestShape, between, events, task

PASSWORD = os.environ["LAB_USER_PASSWORD"]  # required; see docs/security/secrets.md
BUYABLE = (2, 6)


@events.test_start.add_listener
def provision_stock(environment, **_):
    import requests

    for product_id in BUYABLE:
        response = requests.put(
            f"{environment.host}/__test/products/{product_id}/stock", json={"stock": 1_000_000}, timeout=5
        )
        response.raise_for_status()


class Shopper(HttpUser):
    wait_time = between(0.1, 0.4)

    def on_start(self):
        response = self.client.post("/auth/token", json={"username": "standard_user", "password": PASSWORD})
        response.raise_for_status()
        self.client.headers["authorization"] = f"Bearer {response.json()['accessToken']}"

    @task(4)
    def browse(self):
        with self.client.get("/products", name="GET /products", catch_response=True) as response:
            if response.status_code != 200 or not response.json().get("items"):
                response.failure(f"unexpected catalog response {response.status_code}")

    @task(1)
    def buy(self):
        body = {
            "items": [{"productId": random.choice(BUYABLE), "quantity": 1}],
            "payment": {"cardNumber": "4111111111111111"},
        }
        with self.client.post("/orders", json=body, name="POST /orders", catch_response=True) as response:
            if response.status_code != 201:
                response.failure(f"order not confirmed: {response.status_code}")


class StepLoad(LoadTestShape):
    """Steps of 10 users every 30 s up to 40, then holds. STEP_USERS/STEPS override."""

    step_users = int(os.getenv("STEP_USERS", "10"))
    steps = int(os.getenv("STEPS", "4"))
    step_seconds = int(os.getenv("STEP_SECONDS", "30"))
    hold_seconds = int(os.getenv("HOLD_SECONDS", "30"))

    def tick(self):
        run_time = self.get_run_time()
        ramp = self.steps * self.step_seconds
        if run_time < ramp:
            return (self.step_users * (int(run_time // self.step_seconds) + 1), self.step_users)
        if run_time < ramp + self.hold_seconds:
            return (self.step_users * self.steps, self.step_users)
        return None


@events.quitting.add_listener
def quality_gate(environment, **_):
    """Fails the process (exit 1) when the run breaks the agreed limits."""
    stats = environment.stats.total
    p95 = stats.get_response_time_percentile(0.95) or 0
    if stats.fail_ratio > 0.01 or p95 > 800:
        environment.process_exit_code = 1
        print(f"QUALITY GATE FAILED: fail_ratio={stats.fail_ratio:.4f} p95={p95}ms")
    else:
        print(f"QUALITY GATE PASSED: fail_ratio={stats.fail_ratio:.4f} p95={p95}ms")
