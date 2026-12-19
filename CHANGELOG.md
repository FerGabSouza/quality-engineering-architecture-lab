# Changelog

All notable changes are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-19

### Added
- Controlled system under test: `shop-api` (PostgreSQL, MongoDB, RabbitMQ, WireMock payment provider) and `storefront`.
- Suites: Vitest/MSW, REST Assured + Cucumber, Karate, Playwright API, OpenAPI/JSON Schema/Pact, Playwright (cross-browser, axe-core, visual), Selenium Grid + Cucumber (Screenplay), Robot Framework, pytest integration/DB/messaging/chaos, NFC, Appium, k6/JMeter/Locust.
- GitHub Actions with reusable workflows, path-based selective execution, CodeQL, SonarCloud, Dependabot; quality dashboard for GitHub Pages.

### Fixed
- `shop-api` now reconnects to RabbitMQ after a broker restart; the worker exits on connection loss so the container restarts it (found by the chaos suite).
