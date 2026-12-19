#!/usr/bin/env bash
# Runs a k6 profile in the official container against the local stack and keeps the
# machine-readable summary plus k6's HTML dashboard export for the quality dashboard.
set -euo pipefail
PROFILE="${1:-smoke}"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${RESULTS_DIR:-$HERE/../../reports/raw/k6}"
mkdir -p "$OUT"
docker run --rm --network host --user "$(id -u):$(id -g)" \
  -v "$HERE:/scripts:ro" -v "$OUT:/results" \
  -e PROFILE="$PROFILE" -e SHOP_BASE_URL="${SHOP_BASE_URL:-http://localhost:3000}" \
  -e SOAK_DURATION="${SOAK_DURATION:-30m}" \
  -e K6_WEB_DASHBOARD=true -e K6_WEB_DASHBOARD_EXPORT="/results/k6-$PROFILE-report.html" \
  -e K6_NO_USAGE_REPORT=true \
  grafana/k6:1.4.2 run --summary-export "/results/k6-$PROFILE-summary.json" /scripts/scenarios/checkout-journey.js
