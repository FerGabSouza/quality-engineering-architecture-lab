# 0005 — OpenAPI as contract source of truth, Pact for consumer expectations

## Context

Schemas tend to be duplicated: OpenAPI for documentation, JSON Schema files for REST Assured, ad-hoc shapes in Karate. Duplicates drift silently.

## Decision

- `apps/shop-api/openapi.yaml` is the single source. `contracts/scripts/export-json-schemas.ts` generates draft-04 JSON Schemas (the version REST Assured's validator supports) into `contracts/json-schema/`.
- `contracts/tests/openapi/spec.test.ts` fails when the committed JSON Schemas differ from what the OpenAPI document would generate, and checks every 4xx/5xx is `application/problem+json`.
- `provider-conformance.test.ts` validates live responses against the OpenAPI components with Ajv.
- Pact covers what the storefront actually relies on, generated from the production `api-client.js`. Provider verification runs against the composed stack with provider states implemented through the test endpoints. The verifier swaps the consumer's placeholder token for a real one in a request filter.

## Consequences

- Adding a field means editing the OpenAPI document and running `npm run export:schemas -w contracts`; CI fails otherwise.
- The first provider verification found a real mismatch: the consumer expected `application/json` for error bodies while the provider sends `application/problem+json`. The contract now pins the problem media type.
- No Pact Broker is configured; pacts are exchanged as files inside the monorepo. Publishing to a broker (and `can-i-deploy`) is listed as future work.
