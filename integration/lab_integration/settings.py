"""Connection settings for the docker compose environment, overridable through env vars."""

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    shop_url: str = os.getenv("SHOP_BASE_URL", "http://localhost:3000")
    postgres_dsn: str = os.getenv(
        "POSTGRES_DSN", f"postgresql://lab:{os.getenv('POSTGRES_PASSWORD', 'lab')}@localhost:5432/shop"
    )
    mongo_url: str = os.getenv("MONGO_URL", "mongodb://localhost:27017")
    mongo_db: str = os.getenv("MONGO_DB", "shop_audit")
    rabbit_url: str = os.getenv(
        "RABBITMQ_URL", f"amqp://lab:{os.getenv('RABBITMQ_DEFAULT_PASS', 'lab')}@localhost:5672/%2F"
    )
    rabbit_api: str = os.getenv("RABBITMQ_API", "http://localhost:15672/api")
    rabbit_user: str = "lab"
    rabbit_password: str = os.getenv("RABBITMQ_DEFAULT_PASS", "lab")
    lab_password: str = os.getenv("LAB_USER_PASSWORD", "lab-password")
    compose_project: str = os.getenv("COMPOSE_PROJECT_NAME", "qe-lab")


SETTINGS = Settings()
