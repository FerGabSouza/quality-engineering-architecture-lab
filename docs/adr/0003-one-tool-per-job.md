# 0003 — One tool per job, not every tool everywhere

## Context

The required stack lists three web tools, three API tools and three load tools. Using each of them on the same scenarios would create duplication without teaching anything.

## Decision

Each tool covers the layer or style it is best at, on different targets where possible:

| Tool | Used for | Why here |
|---|---|---|
| Vitest + Fastify `inject` | Component tests of the API with in-memory fakes | Milliseconds per test, runs on every commit |
| Vitest + jsdom + **MSW** | Storefront component tests | MSW mocks at the network layer, so the production `fetch` client is exercised |
| **REST Assured + Cucumber** | Main API regression, custom AssertJ assertions, Restful Booker | Typed Java service objects; BDD where business readers matter |
| **Karate** | Data-driven API checks reading the shared JSON datasets | Its `Examples: read(...)` makes dataset-driven coverage nearly free |
| **Playwright API** | Concurrency (overselling), timeouts budget, request-id propagation | Easy parallel requests in TypeScript |
| **Playwright** | E2E, cross-browser, mobile viewport, axe-core, visual | One runner for four concerns, shared page objects |
| **Selenium + Cucumber** | Storefront checkout on Selenium Grid, Chrome and Firefox | Grid is still common in enterprises; Screenplay (ADR 0004) |
| **Robot Framework** | The Internet (local) with native Given/When/Then and templates | Keyword-driven style for mixed technical/non-technical teams |
| **Pact** | Storefront → shop-api consumer contract | Consumer expectations, provider states |
| **OpenAPI + JSON Schema** | Provider conformance and schema drift | Single source of truth (ADR 0005) |
| **pytest** | Database, messaging, chaos, NFC, Appium | Python fits infrastructure scripting and nfcpy/Appium clients |
| **WireMock** | Payment provider (declines, 5xx, connection reset, 5 s delay) | Fault injection in a real HTTP hop |
| **k6 / JMeter / Locust** | Same journey, same gates, different tools (ADR 0007) | Shows the trade-offs; k6 is the CI gate |

Not used: **MockServer** (WireMock already covers stubbing with fault injection; a second HTTP mock server would duplicate it) and **Cucumber for performance/contracts** (behaviour is kept as traceable `.feature` specs in `performance/specs` and `contracts/specs` instead of forcing a runner integration).

## Consequences

- Each folder answers "why does this exist" in one sentence.
- Some scenarios are intentionally covered at two levels (e.g. payment failures at API and UI level), because the failure modes differ (mapping vs. user messaging).
