#!/usr/bin/env bash
# Runs every suite against the local docker compose stack and writes raw results to
# reports/raw/<suite>, then builds the dashboard. Each suite's exit code is recorded;
# the script keeps going so one failure does not hide the others.
#
#   scripts/run-all.sh            # functional suites + k6 smoke
#   PERF=full scripts/run-all.sh  # also k6 load/stress/spike, JMeter and Locust
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RAW="$ROOT/reports/raw"
cd "$ROOT"
# Credentials come from the environment or .env (make vault); nothing has a default.
if [ -f .env ]; then set -a; . ./.env; set +a; fi
declare -A STATUS

run() {
  local name="$1"; shift
  echo "::group::$name"
  if "$@"; then STATUS[$name]=passed; else STATUS[$name]="failed($?)"; fi
  echo "::endgroup::"
}

reset_sut() { curl -fsS -X POST http://localhost:3000/__test/reset >/dev/null; }

rm -rf "$RAW" && mkdir -p "$RAW"
reset_sut

run shop-api-unit npm run test:ci -w apps/shop-api
run storefront-component npm run test:ci -w apps/storefront
run nfc bash -c "cd nfc && .venv/bin/pytest -q --junitxml=$RAW/nfc/junit.xml --alluredir=$RAW/nfc/allure-results"
run mobile bash -c "cd mobile/appium && .venv/bin/pytest -q --junitxml=$RAW/mobile/junit.xml --alluredir=$RAW/mobile/allure-results"

# OpenAPI + Pact consumer run on the host. The Pact provider verifier runs in a container
# so that an HTTP(S) proxy configured on the host cannot intercept calls to localhost.
run contracts bash -c "cd contracts && npx vitest run tests/openapi tests/pact/consumer --reporter=default --reporter=junit --outputFile.junit=$RAW/contracts/junit-consumer.xml && cp -r pacts $RAW/contracts/"
run contracts-provider docker run --rm --network host -e PACT_DO_NOT_TRACK=true -e LAB_USER_PASSWORD -v "$ROOT:/repo" -w /repo/contracts \
  node:22-bookworm-slim npx vitest run tests/pact/provider --reporter=default --reporter=junit \
  --outputFile.junit=/repo/reports/raw/contracts/junit-provider.xml
reset_sut
run rest-assured bash -c "mvn -B -q -pl api/rest-assured test; rc=\$?; mkdir -p $RAW/rest-assured && cp -r api/rest-assured/target/surefire-reports api/rest-assured/target/allure-results $RAW/rest-assured/; exit \$rc"
run karate bash -c "mvn -B -q -pl api/karate test; rc=\$?; mkdir -p $RAW/karate && cp -r api/karate/target/karate-reports $RAW/karate/; exit \$rc"
run playwright-api env REPORT_DIR="$RAW/playwright-api" npx playwright test -c api/playwright-api

reset_sut
run playwright-chromium bash -c "cd web/playwright && REPORT_DIR=$RAW/playwright-chromium npx playwright test --project=chromium"
run playwright-accessibility bash -c "cd web/playwright && REPORT_DIR=$RAW/playwright-accessibility npx playwright test --project=accessibility"
for project in firefox webkit visual; do
  run "playwright-$project" docker run --rm --network host --ipc=host -e CI=1 -e LAB_USER_PASSWORD -e REPORT_DIR="/repo/reports/raw/playwright-$project" \
    -v "$ROOT:/repo" -w /repo/web/playwright mcr.microsoft.com/playwright:v1.63.0-noble \
    npx playwright test --project="$project"
done
for browser in chrome firefox; do
  port=$([ "$browser" = chrome ] && echo 4444 || echo 4445)
  run "selenium-$browser" bash -c "rm -rf web/selenium/target/surefire-reports; SELENIUM_REMOTE_URL=http://localhost:$port APP_BASE_URL=http://shop-api:3000 mvn -B -q -pl web/selenium test -Dbrowser=$browser; rc=\$?; mkdir -p $RAW/selenium-$browser && cp -r web/selenium/target/surefire-reports $RAW/selenium-$browser/; exit \$rc"
done
run robot web/robot-framework/.venv/bin/robot --outputdir "$RAW/robot" --xunit xunit.xml \
  --listener "allure_robotframework:$RAW/robot/allure-results" web/robot-framework/tests
run integration bash -c "cd integration && CHAOS=${CHAOS:-1} .venv/bin/pytest -q --junitxml=$RAW/integration/junit.xml --alluredir=$RAW/integration/allure-results"

reset_sut
run k6-smoke performance/k6/run.sh smoke
if [ "${PERF:-}" = "full" ]; then
  for profile in load stress spike; do run "k6-$profile" performance/k6/run.sh "$profile"; done
  run jmeter bash -c "performance/jmeter/run.sh | tee /tmp/jmeter-gate.txt; rc=\${PIPESTATUS[0]}; grep 'QUALITY GATE' /tmp/jmeter-gate.txt > $RAW/jmeter/gate.txt; exit \$rc"
  run locust bash -c "performance/locust/run.sh 2>&1 | tee /tmp/locust.txt; rc=\${PIPESTATUS[0]}; grep 'QUALITY GATE' /tmp/locust.txt > $RAW/locust/gate.txt; exit \$rc"
fi

python3 reports/dashboard/build_dashboard.py --raw "$RAW" --out reports/site --history reports/history.json \
  --commit "$(git rev-parse HEAD 2>/dev/null || echo local)" ${ALLURE:+--allure}
cp reports/site/history.json reports/history.json

echo; echo "Suite status:"
failed=0
for name in "${!STATUS[@]}"; do printf '  %-26s %s\n' "$name" "${STATUS[$name]}"; [[ ${STATUS[$name]} == passed ]] || failed=1; done | sort
exit $failed
