# Entry points for local work. Each target maps to what CI runs for the same suite.
SHELL := /bin/bash
PY_MODULES := nfc mobile/appium integration web/robot-framework

# Credentials come from .env (written by `make vault` or filled in by hand); see docs/security/secrets.md.
-include .env
export

.PHONY: help setup up up-all down reset vault secrets-scan lint test unit contracts api web web-cross-browser visual \
        selenium robot integration chaos nfc mobile perf-smoke perf-load perf-stress perf-spike perf-soak \
        jmeter locust all dashboard clean

help: ## List targets
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*## "}{printf "  %-18s %s\n",$$1,$$2}'

setup: ## Install Node, Python and Maven dependencies and Playwright Chromium
	npm ci
	for m in $(PY_MODULES); do (cd $$m && python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt); done
	mvn -B -q test-compile
	npx playwright install chromium

up: ## Start the system under test
	docker compose up -d --build --wait
up-all: ## Start SUT, local demo apps and Selenium Grid
	docker compose --profile demo-apps --profile grid up -d --build --wait
down: ## Stop everything and remove volumes
	docker compose --profile demo-apps --profile grid down -v
vault: ## Start the local secrets vault, store the credentials once and write .env
	scripts/secrets/vault.sh up && scripts/secrets/vault.sh seed && scripts/secrets/vault.sh env
secrets-scan: ## Scan the git history for leaked secrets (gitleaks)
	docker run --rm -v "$$PWD:/repo" zricethezav/gitleaks:v8.28.0 git /repo --no-banner --redact
reset: ## Restore seed data
	curl -fsS -X POST http://localhost:3000/__test/reset

lint: ## ESLint, Prettier, TypeScript, Ruff, Maven compile
	npm run lint && npm run typecheck
	ruff check . && ruff format --check .
	mvn -B -q test-compile

unit: ## Unit/component tests (no stack needed)
	npm test -w apps/shop-api && npm test -w apps/storefront
	cd nfc && .venv/bin/pytest -q
	cd mobile/appium && .venv/bin/pytest -q -m "not device"

contracts: reset ## OpenAPI, JSON Schema and Pact (consumer then provider)
	npm test -w contracts
api: reset ## REST Assured, Karate and Playwright API
	mvn -B -pl api/rest-assured,api/karate test
	npx playwright test -c api/playwright-api
web: reset ## Playwright Chromium + accessibility
	cd web/playwright && npx playwright test --project=chromium --project=accessibility
web-cross-browser: ## Playwright Firefox, WebKit and mobile viewport in the official container
	docker run --rm --network host --ipc=host -e LAB_USER_PASSWORD -v $(PWD):/repo -w /repo/web/playwright \
	  mcr.microsoft.com/playwright:v1.63.0-noble npx playwright test --project=firefox --project=webkit --project=mobile-chrome
visual: ## Visual regression in the container the baselines were made in
	docker run --rm --network host --ipc=host -e LAB_USER_PASSWORD -v $(PWD):/repo -w /repo/web/playwright \
	  mcr.microsoft.com/playwright:v1.63.0-noble npx playwright test --project=visual
selenium: ## Selenium + Cucumber on Grid, Chrome and Firefox
	SELENIUM_REMOTE_URL=http://localhost:4444 APP_BASE_URL=http://shop-api:3000 mvn -B -pl web/selenium test -Dbrowser=chrome
	SELENIUM_REMOTE_URL=http://localhost:4445 APP_BASE_URL=http://shop-api:3000 mvn -B -pl web/selenium test -Dbrowser=firefox
robot: ## Robot Framework against the local copy of The Internet
	web/robot-framework/.venv/bin/robot --outputdir web/robot-framework/results web/robot-framework/tests
integration: ## Database and messaging tests
	cd integration && .venv/bin/pytest -q
chaos: ## Integration tests including container stop/start
	cd integration && CHAOS=1 .venv/bin/pytest -q
nfc: ## NFC simulated tests (hardware tests skip without NFC_READER)
	cd nfc && .venv/bin/pytest -q
mobile: ## Appium tests (device tests need APPIUM_SERVER_URL and an emulator)
	cd mobile/appium && .venv/bin/pytest -q

perf-smoke: ## k6 smoke profile with quality gates
	performance/k6/run.sh smoke
perf-load: ; performance/k6/run.sh load
perf-stress: ; performance/k6/run.sh stress
perf-spike: ; performance/k6/run.sh spike
perf-soak: ; performance/k6/run.sh soak
jmeter: ## JMeter non-GUI run + gate (needs JMETER_HOME or jmeter on PATH)
	performance/jmeter/run.sh
locust: ## Locust step load in the official container
	performance/locust/run.sh

all: ## Every suite + k6 smoke, then the dashboard (PERF=full adds load tools)
	scripts/run-all.sh
dashboard: ## Rebuild the dashboard from reports/raw
	python3 reports/dashboard/build_dashboard.py --raw reports/raw --out reports/site --history reports/history.json
clean:
	rm -rf reports/raw reports/site **/target **/test-results
