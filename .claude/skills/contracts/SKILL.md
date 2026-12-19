---
name: contracts
description: Conventions and review checklist for contract testing (OpenAPI 3.1, exported JSON Schemas, Pact consumer/provider) in contracts/ and apps/shop-api/openapi.yaml. Use when the API shape or a contract test changes.
---
# Contracts

`apps/shop-api/openapi.yaml` is the source of truth (ADR 0005). Everything else is derived or verified against it.

## Pieces

- `contracts/tests/openapi`: the spec is valid, and live responses conform to it (`provider-conformance.test.ts`).
- `contracts/json-schema/*.schema.json`: exported by `npm run export:schemas -w contracts`; used by REST Assured and Karate. A drift test fails if they are stale.
- `contracts/tests/pact/consumer`: storefront expectations (PactV4). Writes `contracts/pacts/*.json`.
- `contracts/tests/pact/provider`: verifies the pact against the running shop-api with state handlers and a token-swapping request filter.
- `contracts/specs/storefront-shop-api.feature`: the same interactions written as Gherkin for traceability.

## Rules

1. Change the OpenAPI document first, then the implementation, then re-export schemas. Commit all three together.
2. Consumer tests describe only what the storefront actually reads. Use matchers (`like`, `eachLike`, `regex`), not literal values, except for enums the UI branches on.
3. Problem responses carry `content-type: application/problem+json`; keep `PROBLEM_HEADERS` in consumer tests.
4. Every provider state used by the consumer has a state handler that sets up data through `/__test` endpoints.
5. A breaking change (removed field, new required field, changed type) is a major version bump of `info.version`.
6. Behind an HTTP proxy, run the provider verification in a container (see `scripts/run-all.sh`).

## Run

```bash
cd contracts && npx vitest run tests/openapi tests/pact/consumer
npx vitest run tests/pact/provider   # needs the stack
```

## Review checklist

- [ ] OpenAPI, schemas and code changed together; drift test green
- [ ] Consumer expectations minimal and matcher-based
- [ ] Provider states implemented for new interactions
- [ ] Versioning decision stated for shape changes
