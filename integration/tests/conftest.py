import os
import subprocess

import pika
import psycopg
import pytest
from pymongo import MongoClient

from lab_integration.settings import SETTINGS
from lab_integration.shop import Shop


@pytest.fixture(scope="session")
def pg():
    with psycopg.connect(SETTINGS.postgres_dsn, autocommit=True) as connection:
        yield connection


@pytest.fixture(scope="session")
def mongo():
    client = MongoClient(SETTINGS.mongo_url, serverSelectionTimeoutMS=3000)
    yield client[SETTINGS.mongo_db]
    client.close()


@pytest.fixture
def rabbit_channel():
    connection = pika.BlockingConnection(
        pika.URLParameters(SETTINGS.rabbit_url)
    )  # simple and sufficient for short-lived test publishers
    channel = connection.channel()
    yield channel
    connection.close()


@pytest.fixture
def shop() -> Shop:
    return Shop().login()


class Compose:
    """Stops and starts compose services; always restores the service it stopped."""

    def __init__(self) -> None:
        self.stopped: list[str] = []

    def _run(self, *args: str) -> None:
        subprocess.run(["docker", "compose", "-p", SETTINGS.compose_project, *args], check=True, capture_output=True)

    def stop(self, service: str) -> None:
        self._run("stop", service)
        self.stopped.append(service)

    def start(self, service: str) -> None:
        self._run("start", service)
        self.stopped.remove(service)

    def restore(self) -> None:
        for service in list(self.stopped):
            self.start(service)


@pytest.fixture
def compose():
    if os.getenv("CHAOS") != "1":
        pytest.skip("chaos tests stop containers; run with CHAOS=1")
    controller = Compose()
    yield controller
    controller.restore()
