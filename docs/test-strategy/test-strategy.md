# Test strategy

## Goals and risks

The lab's product is an order flow where money and stock change hands. The tests are designed around the risks of that flow, not around tool coverage:

| Risk | Where it is tested |
|---|---|
| Wrong totals (shipping threshold, bulk discount) | Vitest boundary tests, REST Assured, Cucumber data tables, Playwright, Selenium |
| Overselling under concurrent checkouts | Playwright API concurrency test, PostgreSQL conditional update |
| Customer charged but order lost, or vice versa | Component tests (payment failure → no order), integration DB tests |
| Payment provider slow/down | WireMock faults; API, UI and Cucumber outlines for 402/502/504; timeout budget test |
| Lost or duplicated order events | Messaging tests: redelivery idempotency, dead-lettering, worker down, broker restart |
| Breaking the storefront with an API change | Pact consumer/provider, OpenAPI conformance, JSON Schema drift |
| Inaccessible checkout | axe-core WCAG 2.1 AA scans in four states, keyboard-only checkout |
| Unintended UI change | Visual regression in a pinned container |
| Latency regression | k6 thresholds on every relevant PR (smoke) and weekly load |
| Malicious or malformed NFC tags | NDEF parser negative/property tests, payload allow-list |

## Levels

```mermaid
flowchart TB
  E2E["E2E / UI — Playwright, Selenium, Robot (≈ 80 runs incl. browsers)"]
  CT["Contract — Pact, OpenAPI, JSON Schema"]
  API["API & integration — REST Assured, Karate, Playwright API, pytest DB/messaging"]
  UNIT["Unit & component — Vitest (+MSW), pytest NFC, Appium config"]
  E2E --> CT --> API --> UNIT
```

The pyramid is not inverted on purpose: business rules are pinned at unit level, and the UI suites check that the rules reach the user (messages, disabled buttons, cart preserved), not recompute every combination.

## Test types covered

| Type | Example |
|---|---|
| End-to-end | `web/playwright/tests/e2e/checkout.spec.ts`, `web/selenium/.../checkout.feature` |
| Functional | Catalog filters, login, cart limits |
| Regression | `@regression` tag in Playwright, Cucumber, Robot; full CI on `main` |
| Smoke | `@smoke` tag; `workflow_dispatch` with `scope=smoke` |
| Integration | `integration/tests/test_messaging.py` (API → RabbitMQ → worker → MongoDB) |
| Component | `apps/shop-api/tests/api.component.test.ts`, `apps/storefront/tests/storefront.test.js` |
| Contract | `contracts/tests/pact`, `contracts/tests/openapi` |
| REST API | `api/*` |
| Mobile | `mobile/appium` (device tests need an emulator) |
| NFC | `nfc/tests` (hardware tests need a reader) |
| Cross-browser | Playwright Chromium/Firefox/WebKit/Pixel 7; Selenium Chrome/Firefox |
| Accessibility | `web/playwright/tests/accessibility` |
| Visual regression | `web/playwright/tests/visual` |
| Database | `integration/tests/test_database.py` (constraints, FK, transactional consistency) |
| Messaging | `integration/tests/test_messaging.py` |
| Positive / negative | e.g. `invalid-orders.json`, malformed NDEF, invalid credentials template in Robot |
| Parameterised / data-driven | JUnit `@MethodSource`/`@CsvFileSource`, Karate `Examples: read()`, `it.each`, `pytest.mark.parametrize`, Robot templates |
| Real services | Everything under the compose stack (real PostgreSQL, MongoDB, RabbitMQ) |
| Mocks and stubs | MSW, in-memory fakes, Playwright `page.route`, WireMock |
| Failure, unavailability, timeout | WireMock faults, `test_resilience.py` (stop worker/MongoDB/RabbitMQ), NFC simulated faults |
| Load, stress, spike, soak | `performance/k6` profiles; JMeter and Locust load |

## Mocked versus real

| Suite | Database / broker | Payment provider | Network |
|---|---|---|---|
| Vitest component (API) | in-memory fakes | stub | none |
| Vitest + MSW (storefront) | — | — | mocked with MSW |
| Pact consumer | — | — | Pact mock server |
| Everything on the stack | **real** containers | WireMock (HTTP, real hop) | real |
| Playwright resilience spec | real | real | single request stubbed with `page.route` |
| Chaos tests | real, stopped and restarted | WireMock | real |

## Environments

| `TARGET_ENV` / setting | Targets | Used for |
|---|---|---|
| local (default) | docker compose (`localhost`) | everything, including load |
| public | public Restful Booker / The Internet / SauceDemo | opt-in functional smoke only, never load |

## Entry and exit criteria

- A PR merges when the `gate` job passes: all executed suites green, k6 smoke thresholds met, no new CodeQL alerts of high severity, SonarCloud quality gate green (when configured).
- Load profiles failing their thresholds block a release but not a PR.
