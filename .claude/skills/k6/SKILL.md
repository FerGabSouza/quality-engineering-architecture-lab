---
name: k6
description: Conventions and review checklist for k6 performance tests and their quality gates in performance/k6. Use when writing, changing or reviewing k6 scenarios, profiles or thresholds.
---
# k6

`performance/k6/scenarios/checkout-journey.js` runs the browse, login and order journey. Profiles in `lib/profiles.js` (smoke, load, stress, spike, soak) use `ramping-arrival-rate`, so throughput is controlled and latency is measured honestly under load.

## Rules

1. Only local or authorised targets. `SHOP_BASE_URL` defaults to the local stack; never point a profile at a public host.
2. Thresholds are the quality gate. Change a threshold only with a measured baseline in the PR description (p50/p95/p99 from at least three runs).
3. Tag requests with `name` so thresholds can target one endpoint (`http_req_duration{name:POST /orders}`).
4. Business checks (`check`) for status and key fields; `checks` rate must stay above 99%.
5. Data setup in `setup()` through `/__test` endpoints (stock provisioning, login). No per-iteration resets.
6. No remote module imports (jslib) at runtime: the runner may have no internet access.
7. Outputs: `--summary-export` JSON and the web dashboard HTML in `reports/raw/k6/`. The dashboard reads those files; do not hand-edit numbers.

## Run

```bash
performance/k6/run.sh smoke
SOAK_DURATION=10m performance/k6/run.sh soak
```

## Review checklist

- [ ] Target is local or authorised
- [ ] Threshold changes backed by baseline numbers
- [ ] Requests named; checks meaningful
- [ ] Profile shape explained when changed
