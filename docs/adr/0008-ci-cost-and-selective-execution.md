# 0008 — CI on free-tier runners: reusable workflows and selective execution

## Context

Free GitHub-hosted minutes are limited, and a monorepo with a dozen suites would burn them quickly if every change ran everything.

## Decision

- **Reusable workflow** `_suite.yml` (checkout, toolchain, optional stack, run, upload results) and **composite actions** `setup-toolchain` and `start-stack` remove repetition; every suite job is ~10 lines.
- **Selective execution** with `dorny/paths-filter`: a PR only runs suites whose folders changed; changes to `apps/`, `test-data/`, compose or CI run everything. Pushes to `main` and manual runs always run everything.
- **Matrices** for browsers (Playwright Chromium/Firefox/WebKit/accessibility, Selenium Chrome/Firefox), API modules and unit suites.
- **Caching:** npm, Maven and pip caches keyed by lockfiles/requirements through the setup actions.
- **Concurrency:** superseded PR runs are cancelled.
- Expensive work is scheduled: load/stress/soak weekly or manual; chaos tests on `main` only; Android emulator manual only.
- A final `gate` job fails if any executed suite failed; skipped suites (unchanged areas) do not fail it.
- CodeQL (JS/TS, Java, Python, Actions), SonarCloud (skipped without `SONAR_TOKEN`), Dependabot (grouped weekly updates) and actionlint.

## Consequences

- A docs-only PR costs one static-analysis job.
- The workflows were validated with actionlint but, until the repository is pushed, not executed on GitHub-hosted runners.
