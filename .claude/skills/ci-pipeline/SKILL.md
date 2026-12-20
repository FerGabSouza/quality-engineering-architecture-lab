---
name: ci-pipeline
description: Conventions and review checklist for GitHub Actions workflows, composite actions, docker compose, the Makefile and scripts. Use when changing anything under .github/, docker-compose.yml, Makefile or scripts/.
---
# CI pipeline

## Layout

- `_suite.yml`: reusable job. Sets up the toolchain, starts the stack, runs one command, writes a job summary and uploads `results-<name>` (raw, for the dashboard) and `report-<name>` (HTML + single-file Allure, to download).
- One workflow per framework (`vitest`, `rest-assured`, `karate`, `playwright-api`, `contracts`, `playwright-web`, `selenium`, `robot-framework`, `integration`, `nfc`, `appium`, `k6`, `jmeter`, `locust`). Each has `workflow_call` and `workflow_dispatch`, so it runs inside CI or alone from the Actions tab.
- `ci.yml`: detects changed areas (`dorny/paths-filter`), calls the affected framework workflows, builds the dashboard, applies the gate and deploys Pages on `main`.
- `performance.yml`: weekly and manual load profiles. `codeql.yml`, `sonarcloud.yml`, Dependabot.
- Composite actions: `setup-toolchain` (Node/Java/Python with caches), `start-stack` (compose up with `--wait`).

## Rules

1. Pin actions to a major tag that exists; container images to an exact version or digest.
2. `permissions: contents: read` at the top of every workflow; widen per job only.
3. Secrets reach suites only through `_suite.yml` env, from GitHub Secrets with no fallback; a new key also goes into its "Check required secrets" step, `.env.example`, `scripts/secrets/vault.sh` and `docs/security/secrets.md`. Call reusable workflows with `secrets: inherit`. No credential literals in workflows, compose, Makefile or scripts.
4. New suites: add a framework workflow, a `changes` filter if needed, the job in `ci.yml` and in the `needs` of `report` and `gate`.
5. Every compose service used with `--wait` needs a health check.
6. Keep free-plan limits in mind: heavy profiles only on schedule or dispatch, artifacts kept 14 days.
7. Run `actionlint` before pushing: `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:1.7.12`.

## Review checklist

- [ ] actionlint clean
- [ ] Permissions minimal; secrets not echoed
- [ ] New job wired into `report` and `gate`
- [ ] Selective execution still correct for the touched paths
