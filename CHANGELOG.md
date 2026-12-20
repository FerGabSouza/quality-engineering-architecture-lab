# Changelog

All notable changes are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- One GitHub Actions workflow per framework, runnable on its own, each publishing a downloadable `report-<suite>` artifact (native HTML + single-file Allure) and a job summary.
- Local secrets vault (OpenBao) with `scripts/secrets/vault.sh`; repository secrets mapped in CI; gitleaks history scan.
- Framework skills, a `lab-review` skill, five agents and a commit hook that requires a review of the staged diff.
- `smoke` markers for the NFC, integration and Playwright API suites.

### Changed
- Credentials: no defaults left in the repository. Compose, the API, every suite and the load scripts require the values from the environment; CI reads them only from GitHub Secrets and fails early naming a missing key; `make vault` also stores the demo-app passwords and a random dev root token.
- JUnit 6, Cucumber 8, REST Assured 7 and Allure 3 (with `allure-jupiter` and `allure-cucumber8-jvm`); REST Assured timeouts use the new `connectTimeout`/`readTimeout` API.
- npm: amqplib 2, @apidevtools/swagger-parser 13, jsdom 31, plus minor updates (fastify, pg, zod, axe-core).
- Images: RabbitMQ 4.4, WireMock 3.13.3, OpenBao 2.7.3, Locust 2.48.

### Fixed
- Cart buttons now have accessible names that start with their visible text (WCAG 2.5.3), found by axe-core 4.14.
- The shop-api image copies workspace-level `node_modules`, so a nested dependency no longer breaks start-up.
- `docker compose up --wait` failed in CI because the worker had no health check; it now writes a heartbeat checked by the container.
- JMeter logins returned 401 because the plan used a plugin-only function for the password.
- Locust could not write its CSV files when the results folder belonged to another user.
- Credentials no longer reach REST Assured Allure attachments or Karate logs.
- Dashboard: suites that did not run are listed as such instead of showing empty rows.

## [0.1.0] - 2026-12-19

### Added
- Controlled system under test: `shop-api` (PostgreSQL, MongoDB, RabbitMQ, WireMock payment provider) and `storefront`.
- Suites: Vitest/MSW, REST Assured + Cucumber, Karate, Playwright API, OpenAPI/JSON Schema/Pact, Playwright (cross-browser, axe-core, visual), Selenium Grid + Cucumber (Screenplay), Robot Framework, pytest integration/DB/messaging/chaos, NFC, Appium, k6/JMeter/Locust.
- GitHub Actions with reusable workflows, path-based selective execution, CodeQL, SonarCloud, Dependabot; quality dashboard for GitHub Pages.

### Fixed
- `shop-api` now reconnects to RabbitMQ after a broker restart; the worker exits on connection loss so the container restarts it (found by the chaos suite).
