# 0006 — Test data management and isolation in a shared environment

## Context

Suites run in parallel (Playwright workers, JUnit concurrent classes, Karate threads, Cucumber parallel scenarios) against one shared database.

## Decision

- **Seed data** lives in the SUT and is restored with `POST /__test/reset` once per run (Playwright global setup, `scripts/run-all.sh`), never per test.
- **Shared read-only datasets** live in `test-data/` (payment scenarios, invalid orders, users) and are read by several frameworks, so business rules are written once.
- **Mutable data is created per test** through builders/factories (`OrderRequestBuilder`, `BookingFactory` with Datafaker).
- **Product ownership:** the few tests that must set stock own a product id (documented in `test-data/README.md`). Other tests use high-stock products and never assert exact stock.
- Secrets (`LAB_USER_PASSWORD`, `TOKEN_SECRET`) come from environment variables / GitHub secrets; defaults exist only for the local stack and are documented as such.

## Consequences

- No test depends on execution order.
- Parallelism is safe without per-test database resets, which keeps runs fast.
- A new stock-mutating test must claim a product in the table.
