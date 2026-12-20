"""Connection settings for the docker compose environment.

Credentials have no defaults: they come from the environment (GitHub Secrets in CI, the vault
or .env locally). See docs/security/secrets.md.
"""

import os
from dataclasses import dataclass, field


def required_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is not set: run 'make vault' or see docs/security/secrets.md")
    return value


@dataclass(frozen=True)
class Settings:
    shop_url: str = os.getenv("SHOP_BASE_URL", "http://localhost:3000")
    mongo_url: str = os.getenv("MONGO_URL", "mongodb://localhost:27017")
    mongo_db: str = os.getenv("MONGO_DB", "shop_audit")
    rabbit_api: str = os.getenv("RABBITMQ_API", "http://localhost:15672/api")
    rabbit_user: str = "lab"
    compose_project: str = os.getenv("COMPOSE_PROJECT_NAME", "qe-lab")
    rabbit_password: str = field(default_factory=lambda: required_env("RABBITMQ_DEFAULT_PASS"))
    lab_password: str = field(default_factory=lambda: required_env("LAB_USER_PASSWORD"))

    @property
    def postgres_dsn(self) -> str:
        return os.getenv(
            "POSTGRES_DSN",
            f"postgresql://lab:{required_env('POSTGRES_PASSWORD')}@localhost:5432/shop",
        )

    @property
    def rabbit_url(self) -> str:
        return os.getenv("RABBITMQ_URL", f"amqp://lab:{self.rabbit_password}@localhost:5672/%2F")


SETTINGS = Settings()
