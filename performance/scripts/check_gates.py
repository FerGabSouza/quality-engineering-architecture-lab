"""Performance quality gate for tools without built-in thresholds (JMeter).

k6 gates are thresholds inside the script and Locust gates run in a quitting hook;
this script applies the same limits to JMeter's dashboard statistics.json.
"""

import json
import sys

GATES = {
    "GET /products": {"pct2ResTime": 300},  # JMeter pct2 = 95th percentile by default
    "POST /orders": {"pct2ResTime": 800, "pct3ResTime": 2000},
}
MAX_ERROR_PCT = 1.0


def main(tool: str, path: str) -> int:
    if tool != "jmeter":
        raise SystemExit(f"unsupported tool {tool}")
    with open(path, encoding="utf-8") as handle:
        stats = json.load(handle)
    failures = []
    total = stats["Total"]
    if total["errorPct"] > MAX_ERROR_PCT:
        failures.append(f"error rate {total['errorPct']:.2f}% > {MAX_ERROR_PCT}%")
    for label, limits in GATES.items():
        row = stats.get(label)
        if row is None:
            failures.append(f"no samples for {label}")
            continue
        for metric, limit in limits.items():
            if row[metric] > limit:
                failures.append(f"{label} {metric}={row[metric]:.0f}ms > {limit}ms")
    for failure in failures:
        print(f"GATE FAILED: {failure}")
    print("QUALITY GATE " + ("FAILED" if failures else "PASSED") + f" ({total['sampleCount']} samples)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
