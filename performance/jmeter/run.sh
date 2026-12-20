#!/usr/bin/env bash
# Non-GUI JMeter run with the HTML dashboard. Uses JMETER_HOME or a jmeter on PATH.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${RESULTS_DIR:-$HERE/../../reports/raw/jmeter}"
JMETER="${JMETER_HOME:+$JMETER_HOME/bin/}jmeter"
rm -rf "$OUT" && mkdir -p "$OUT"
"$JMETER" -n -t "$HERE/checkout-load.jmx" \
  -Jhost="${SHOP_HOST:-localhost}" -Jport="${SHOP_PORT:-3000}" \
  -Jthreads="${THREADS:-20}" -Jrampup="${RAMPUP:-20}" -Jduration="${DURATION:-120}" \
  -JdataDir="$HERE/data" -Jpassword="${LAB_USER_PASSWORD:?is not set: run 'make vault' or see docs/security/secrets.md}" \
  -l "$OUT/results.jtl" -j "$OUT/jmeter.log" -e -o "$OUT/html"
python3 "$HERE/../scripts/check_gates.py" jmeter "$OUT/html/statistics.json"
