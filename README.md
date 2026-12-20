# quality-engineering-architecture-lab

[![CI](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/ci.yml)
[![Performance](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/performance.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/performance.yml)
[![CodeQL](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/codeql.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/codeql.yml)
[![SonarCloud](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/sonarcloud.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/sonarcloud.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=FerGabSouza_quality-engineering-architecture-lab&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=FerGabSouza_quality-engineering-architecture-lab)

*Português: [README.pt-BR.md](README.pt-BR.md)*

A working lab of test architectures for one realistic system: an order API with PostgreSQL, MongoDB, RabbitMQ and an external payment provider, plus a web storefront. Every suite runs against a local `docker compose` stack, and a dashboard published to GitHub Pages is built only from the results those runs produce.

**Dashboard:** https://fergabsouza.github.io/quality-engineering-architecture-lab/ (published by CI from `main`)

## What it demonstrates

- **Test design driven by risk**: totals at boundaries, overselling under concurrency, payment timeouts, lost or duplicated events, contract drift ([test strategy](docs/test-strategy/test-strategy.md)).
- **One tool per job**: REST Assured, Karate and Playwright API each cover a different angle of the API; Playwright, Selenium Grid and Robot Framework cover different UI concerns ([ADR 0003](docs/adr/0003-one-tool-per-job.md)).
- **Contracts with a single source of truth**: OpenAPI generates the JSON Schemas; Pact is generated from the production client ([ADR 0005](docs/adr/0005-openapi-as-contract-source-of-truth.md)).
- **Resilience tests that found a real defect**: the chaos suite showed the API never reconnected to RabbitMQ after a broker restart; it was fixed and the test stays as a regression check.
- **Performance quality gates**: k6 thresholds on every relevant PR; JMeter and Locust model the same journey ([ADR 0007](docs/adr/0007-performance-quality-gates.md)).
- **NFC**: NDEF codec and Type 2 tag layout validated against an independent implementation, with a strict line between simulated and hardware tests ([ADR 0011](docs/adr/0011-nfc-simulation-and-hardware-boundary.md)).
- **CI built for free-tier minutes**: reusable workflows, matrices, caches, path-based selective execution, CodeQL, SonarCloud, Dependabot ([ADR 0008](docs/adr/0008-ci-cost-and-selective-execution.md)).

## Architecture

```mermaid
flowchart LR
  SF[storefront] --> API[shop-api]
  API --> PG[(PostgreSQL)]
  API --> PAY[payment-gateway<br/>WireMock]
  API --> MQ{{RabbitMQ}} --> W[worker] --> MG[(MongoDB)]
  subgraph demo-apps profile
    TI[The Internet]
    RB[Restful Booker]
  end
  subgraph grid profile
    SC[Selenium Chrome]
    SFX[Selenium Firefox]
  end
```

More diagrams (checkout sequence, test architecture, CI) in [docs/architecture/overview.md](docs/architecture/overview.md) and [docs/test-strategy/ci-pipeline.md](docs/test-strategy/ci-pipeline.md).

## Stack

| Area | Tools | Folder |
|---|---|---|
| System under test | TypeScript, Fastify, PostgreSQL, MongoDB, RabbitMQ, WireMock | `apps/`, `infrastructure/` |
| Unit / component | Vitest, MSW, jsdom, Testing Library | `apps/*/tests` |
| API | REST Assured + Cucumber (Java 21), Karate, Playwright API | `api/` |
| Contracts | OpenAPI 3.1, JSON Schema, Pact (V4) | `contracts/` |
| Web | Playwright (Chromium, Firefox, WebKit, mobile viewport), Selenium Grid + Cucumber, Robot Framework | `web/` |
| Accessibility / visual | axe-core, Playwright screenshots | `web/playwright/tests/` |
| Integration | pytest, psycopg, pymongo, pika | `integration/` |
| Mobile | Appium (Android; iOS options prepared) | `mobile/appium/` |
| NFC | Python NDEF/Type 2 implementation, Hypothesis, ndeflib (oracle), nfcpy (hardware) | `nfc/` |
| Performance | k6, JMeter, Locust | `performance/` |
| Reporting | Allure, native reports, static dashboard | `reports/` |
| CI/CD | GitHub Actions, CodeQL, SonarCloud, Dependabot | `.github/` |

## Prerequisites

- Docker 24+ with Compose v2
- Node.js 22, Java 21 + Maven 3.9, Python 3.13
- ~6 GB free RAM for the full stack with Selenium Grid
- Optional: JMeter 5.6 (`JMETER_HOME`), Android SDK + Appium 3, a USB NFC reader

## Quick start

```bash
make vault                      # generate credentials in a local vault and write .env (or fill .env.example by hand)
make setup                      # npm ci, Python venvs, Maven compile, Playwright Chromium
make up-all                     # SUT + demo apps + Selenium Grid (waits for health checks)
make all                        # every suite + k6 smoke, then reports/site/index.html
```

Open `reports/site/index.html`. `PERF=full make all` adds k6 load/stress/spike, JMeter and Locust (~20 minutes).

## Running one framework

| Command | What it runs |
|---|---|
| `make unit` | Vitest (API + storefront), NFC, Appium unit tests, no stack needed |
| `make contracts` | OpenAPI validation, schema drift, Pact consumer then provider |
| `mvn -pl api/rest-assured test` | REST Assured + Cucumber (`-Dgroups=smoke`, `-Dcucumber.filter.tags=@smoke`) |
| `mvn -pl api/karate test` | Karate (`-Dkarate.options.tags=@smoke`) |
| `npx playwright test -c api/playwright-api` | Playwright API |
| `make web` / `make web-cross-browser` / `make visual` | Playwright Chromium + axe / Firefox, WebKit, Pixel 7 / visual |
| `make selenium` | Selenium + Cucumber on Grid (Chrome, Firefox) |
| `make robot` | Robot Framework against the local The Internet |
| `make integration` / `make chaos` | DB + messaging / plus container stop-start tests |
| `make nfc` / `make mobile` | NFC simulated / Appium (device tests need an emulator) |
| `make perf-smoke` … `make perf-soak`, `make jmeter`, `make locust` | Performance profiles |

## Example scenarios

```gherkin
Scenario Outline: Payment failure "<case>" is reported and nothing is confirmed
  When I order 1 unit of product 6 paying with card "<card>"
  Then the API answers <status> with problem "<problem>"
  Examples: Gateway faults
    | case             | card             | status | problem                     |
    | connection reset | 4000000000000341 | 502    | payment-gateway-unavailable |
    | slow response    | 4000000000000119 | 504    | payment-gateway-timeout     |
```

- 12 parallel orders for the last 5 units must produce exactly 5 confirmations and 7 `409`s (`api/playwright-api/tests/orders.spec.ts`).
- An order placed while the worker is stopped is audited once the worker returns (`integration/tests/test_resilience.py`).
- A malformed message is rejected and lands in the dead-letter queue (`integration/tests/test_messaging.py`).

Test cards (WireMock): `4111111111111111` approved · `…0002` insufficient funds · `…0069` expired · `…0500` gateway 500 · `…0341` connection reset · `…0119` 5 s delay.

## Mocked and real dependencies

Unit and component suites use in-memory fakes and MSW. Everything else runs against real PostgreSQL, MongoDB and RabbitMQ containers; only the payment provider is simulated (WireMock, over real HTTP). Details: [test strategy](docs/test-strategy/test-strategy.md#mocked-versus-real).

## Reports

- `reports/site/index.html`: totals, per-framework results, failures, performance (p50/p95/p99, throughput, errors), contracts, history, evidence and links to native reports.
- Native reports: Playwright HTML (traces, videos, screenshots on failure), Karate, Robot log/report, k6 web dashboard export, JMeter HTML dashboard, Locust HTML.
- Allure: `ALLURE=1 make all` merges Allure results from Playwright, JUnit/Cucumber, pytest and Robot.
- In GitHub Actions every framework has its own workflow, and every run uploads a `report-<suite>` artifact with the native HTML report and a single-file Allure report. Download it from the run page (Artifacts) or with `gh run download <run-id> --pattern 'report-*'`. Details in [CI pipeline](docs/test-strategy/ci-pipeline.md).

## Secrets

No password, token or signing key is stored in the repository, not even a local default. Locally they live in a vault: `make vault` starts OpenBao (open-source Vault), generates random values, asks once for the demo-app passwords and writes a git-ignored `.env`; `scripts/secrets/vault.sh exec -- <command>` runs a command with them without writing anything to disk. In CI they come only from GitHub Secrets, and the jobs fail early, naming the missing key, when one is not set. gitleaks scans the full history on every push. See [docs/security/secrets.md](docs/security/secrets.md).

## Agents and skills

`.claude/skills/` has one skill per framework (structure, rules, commands and a review checklist) and a `lab-review` skill that picks the right ones for a change from `scripts/review/changed-areas.sh`. `.claude/agents/` has a code reviewer, a test author, a flaky test investigator, a pipeline maintainer and a performance analyst. A hook in `.claude/settings.json` blocks `git commit` from Claude Code until the staged diff was reviewed. The checklists are plain Markdown and apply to human reviewers too. Entry point: [CLAUDE.md](CLAUDE.md).

## Known limitations

- Public demo sites (SauceDemo, public Restful Booker/The Internet) are opt-in and were not reachable from the build environment; local containers are used instead ([ADR 0002](docs/adr/0002-public-demo-apps-run-locally.md)).
- Appium device tests and NFC hardware tests were not executed (no emulator, device or reader). They are skipped, not reported as passed.
- iOS: capabilities are prepared; no macOS runner or iOS build was used.
- Pacts are shared as files; no Pact Broker.
- Performance limits are a baseline for the reference stack on one machine, not capacity claims. The stress profile did not reach the breaking point.
- The SUT does not refund a payment if stock runs out between charge and commit (documented in [architecture](docs/architecture/overview.md)).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `docker compose up` times out | `docker compose ps` and `docker compose logs shop-api`; the API waits for all four dependencies to be healthy |
| Port already in use (3000, 5432, 5672, 27017, 4444) | Stop the local service or change the host port in `docker-compose.yml` |
| Visual tests fail locally only | Run `make visual` (container); baselines are not valid outside it ([ADR 0009](docs/adr/0009-visual-baselines-in-container.md)) |
| Stock-related assertions fail after many runs | `make reset` |
| Selenium cannot open the storefront | Grid nodes reach the API as `http://shop-api:3000`; set `APP_BASE_URL` accordingly |
| Pact provider verification gets 403/"CONNECT" errors | A corporate HTTP proxy is intercepting localhost; run the verifier without the proxy or in a container on the host network |
| Docker build fails with certificate errors behind a proxy | `docker build --secret id=extra_ca,src=/path/ca.crt ...` (the Dockerfile accepts an extra CA) |

## Documentation

- [Architecture](docs/architecture/overview.md) · [Test strategy](docs/test-strategy/test-strategy.md) · [CI pipeline](docs/test-strategy/ci-pipeline.md) · [Mobile and NFC](docs/test-strategy/mobile-and-nfc.md)
- [Architecture Decision Records](docs/adr/README.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE)
