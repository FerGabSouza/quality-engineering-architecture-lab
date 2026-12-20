#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${RESULTS_DIR:-$HERE/../../reports/raw/locust}"
mkdir -p "$OUT"
docker run --rm --network host --user "$(id -u):$(id -g)" -v "$HERE:/mnt/locust:ro" -v "$OUT:/results" \
  -e STEP_USERS -e STEPS -e STEP_SECONDS -e HOLD_SECONDS -e LAB_USER_PASSWORD \
  locustio/locust:2.48.0 -f /mnt/locust/locustfile.py --headless \
  --host "${SHOP_BASE_URL:-http://localhost:3000}" \
  --csv /results/locust --html /results/locust-report.html
