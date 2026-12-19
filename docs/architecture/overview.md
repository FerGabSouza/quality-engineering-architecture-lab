# Architecture

## System under test

```mermaid
flowchart LR
  subgraph Browser
    SF[storefront<br/>HTML + ES modules]
  end
  SF -- REST/JSON --> API[shop-api<br/>Fastify, TypeScript]
  API -- SQL --> PG[(PostgreSQL<br/>products, orders)]
  API -- POST /v1/charges<br/>2 s timeout --> PAY[payment-gateway<br/>WireMock]
  API -- publish order.confirmed<br/>confirm channel --> MQ{{RabbitMQ<br/>exchange: orders}}
  MQ -- orders.audit --> W[shop-worker]
  MQ -. malformed .-> DLQ[[orders.audit.dlq]]
  W -- idempotent upsert --> MG[(MongoDB<br/>order_events)]
  API -- GET /orders/:id/events --> MG
```

Checkout sequence and failure handling:

```mermaid
sequenceDiagram
  participant C as Client
  participant A as shop-api
  participant P as Payment (WireMock)
  participant D as PostgreSQL
  participant Q as RabbitMQ
  C->>A: POST /orders (Bearer token)
  A->>A: validate body (zod), price lines
  A->>P: charge(total) with idempotency-key
  alt declined
    P-->>A: 402
    A-->>C: 402 problem+json (payment-declined)
  else 5xx / reset / > 2 s
    A-->>C: 502 or 504 problem+json
  else approved
    P-->>A: 201 paymentId
    A->>D: BEGIN; conditional stock update; insert order; COMMIT
    alt stock gone (concurrent order)
      A-->>C: 409 out-of-stock
    else committed
      A->>Q: publish ORDER_CONFIRMED (failure logged, order kept)
      A-->>C: 201 order
    end
  end
```

Known simplification: when stock runs out between the payment and the commit, the charge is not refunded. A real system would void the payment or reserve stock first; the lab keeps the gap visible rather than hiding it.

## Test architecture

```mermaid
flowchart TB
  subgraph Fast["No stack needed (every commit)"]
    U1[Vitest: shop-api unit/component]
    U2[Vitest + MSW: storefront]
    U3[pytest: NFC simulated]
    U4[pytest: Appium config + NFC handoff]
    PC[Pact consumer]
    OAS[OpenAPI lint + schema drift]
  end
  subgraph Stack["docker compose stack"]
    RA[REST Assured + Cucumber]
    KA[Karate]
    PWA[Playwright API]
    PV[Pact provider + OpenAPI conformance]
    PW[Playwright E2E · cross-browser · axe · visual]
    SE[Selenium Grid + Cucumber · Screenplay]
    RB[Robot Framework → The Internet]
    IT[pytest: DB · messaging · chaos]
    K6[k6 / JMeter / Locust]
  end
  TD[(test-data/)] --> RA & KA & PWA & PW
  OAS -->|generates| JS[(contracts/json-schema)] --> RA
  PC -->|pact file| PV
  Stack --> RAW[(reports/raw)]
  Fast --> RAW
  RAW --> DASH[Dashboard + Allure → GitHub Pages]
```

## Repository layout

```text
apps/                 system under test (shop-api, storefront)
api/                  rest-assured (Java), karate (Java), playwright-api (TS)
web/                  playwright (TS: e2e, accessibility, visual), selenium (Java), robot-framework
contracts/            OpenAPI checks, generated JSON Schemas, Pact consumer/provider, Gherkin specs
integration/          pytest: PostgreSQL, MongoDB, RabbitMQ, chaos
nfc/                  NDEF codec, Type 2 tag layout, simulated reader, hardware tests
mobile/appium/        Appium (Android executed target, iOS options prepared)
performance/          k6, jmeter, locust, gate script, Gherkin specs
infrastructure/       WireMock mappings
test-data/            shared datasets and ownership rules
reports/dashboard/    dashboard generator (outputs to reports/site)
scripts/              run-all.sh
docs/                 ADRs, architecture, test strategy
```

Deviations from the suggested structure, and why:

- `accessibility/` and `visual-regression/` are Playwright projects under `web/playwright/tests/` because they reuse the same fixtures and page objects; separate top-level folders would duplicate them.
- `mocks/` became `infrastructure/wiremock/` (the only standalone mock server) plus MSW handlers next to the storefront tests that use them.
- `apps/` was added for the system under test (ADR 0001).
