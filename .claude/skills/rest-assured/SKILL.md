---
name: rest-assured
description: Conventions and review checklist for the REST Assured + JUnit 5 + Cucumber API suite in api/rest-assured. Use when writing, changing or reviewing Java API tests there.
---
# REST Assured

`api/rest-assured` tests the shop API and the local Restful Booker (`demo-apps` profile, port 3001).

## Structure

- `config/Environment`: base URLs from system properties, then env vars, then `environments/*.properties`. Credentials (`LAB_USER_PASSWORD`, `BOOKER_ADMIN_PASSWORD`) only from env vars, never from a file.
- `client/Specs`: the only place that builds `RequestSpecification` (timeouts, `x-request-id`, logging, Allure via `RedactingAllureFilter`).
- `client/ShopApi`, `client/BookerApi`: service objects, one method per endpoint, returning `Response` or a model.
- `builders/OrderRequestBuilder`, `BookingFactory` (Datafaker): test data. `model/`: records mapped with Jackson.
- `assertions/ProblemAssert`: custom AssertJ assertions for RFC 9457 problem responses.
- `support/Schemas`: JSON Schema matchers backed by `contracts/json-schema`.
- `tests/`: JUnit 5 tests. `steps/` + `features/`: Cucumber, run by `RunCucumberTest`.

## Rules

1. Tests call service objects, never `given()` directly.
2. Build request bodies with the builder; inline JSON only for deliberately malformed payloads.
3. Assert the business outcome first (status + problem type or domain field), then the schema.
4. `@Tag("smoke")` / `@Tag("regression")` on JUnit tests; `@smoke` / `@regression` on scenarios.
5. Parallel execution is on (classes in parallel). Shared mutable state is a bug; use `ScenarioContext` in Cucumber.
6. Product 3 belongs to this suite (`test-data/README.md`). Reset with `POST /__test/reset` only in global setup, never in a single test.
7. Never log request bodies of `/auth` calls; keep `RedactingAllureFilter` in `Specs`.

## Run

```bash
mvn -pl api/rest-assured test                     # all
mvn -pl api/rest-assured test -Dgroups=smoke -Dcucumber.filter.tags=@smoke
```

## Review checklist

- [ ] Uses service objects, builders and `ProblemAssert`
- [ ] Negative cases assert the problem `type`, not only the status
- [ ] No `Thread.sleep`; asynchronous checks use Awaitility with a deadline
- [ ] Thread-safe under parallel classes
- [ ] Tags set; credentials only from `Environment`
