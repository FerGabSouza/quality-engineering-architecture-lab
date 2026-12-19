# 0001 — Monorepo with a controlled system under test

## Context

The lab has to show integration, contract, messaging, database, failure and performance testing. Public demo sites cover UI and simple REST, but none of them lets us see the database, drive a payment provider into a timeout, stop a message broker or load-test legally. A lab that only points at third-party sites can show tool syntax but not test design.

## Decision

- The repository contains its own system under test in `apps/`: `shop-api` (TypeScript/Fastify, PostgreSQL, MongoDB, RabbitMQ, a WireMock payment provider) and a dependency-free `storefront`.
- All suites live in one repository, one folder per tool/layer, with shared `test-data/` and `contracts/`.
- The SUT is small on purpose (8 endpoints), but its rules have real boundaries (free-shipping threshold, bulk discount, stock reservation under concurrency, payment failure mapping) so tests have something to find.
- The SUT exposes `/__test/*` endpoints only when `ENABLE_TEST_ENDPOINTS=true`.

## Consequences

- Every suite runs offline against `docker compose`, in CI and on a laptop.
- Cross-cutting changes (an API field) are one pull request touching SUT, contract and tests together, and path filters decide which suites run (ADR 0008).
- The SUT is code that must be maintained; it has its own unit and component tests.
- Test-only endpoints are an attack surface if enabled outside test environments; the flag defaults to off.
