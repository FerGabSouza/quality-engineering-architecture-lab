# 0007 — Open-model load and thresholds as performance quality gates

## Context

Closed-model tests (fixed virtual users looping) slow down when the system slows down, hiding latency problems. Gates that only exist in a report are ignored.

## Decision

- k6 uses `ramping-arrival-rate` (open model): the arrival rate is set by the test. Profiles: smoke, load, stress, spike, soak (`performance/k6/lib/profiles.js`).
- Gates are k6 thresholds per endpoint (`p95`, `p99`, error rate, checks, dropped iterations). A failed threshold makes k6 exit non-zero, which fails the job. Stress aborts early when the error budget is exceeded.
- 402 (declined card) is declared an expected status so business declines do not count as HTTP failures.
- JMeter and Locust model the same journey. Their gates are applied by `performance/scripts/check_gates.py` (JMeter `statistics.json`) and a Locust `quitting` hook.
- CI runs the k6 smoke profile on relevant pull requests; heavier profiles run weekly or on demand (ADR 0008).
- Behaviour is specified in `performance/specs/checkout-performance.feature` for traceability.

## Consequences

- Absolute numbers depend on the machine. The limits are a regression baseline for the reference stack, not capacity claims.
- On the build machine the stress profile reached 200 requests/s without errors, so the breaking point of this stack was not found; raising the stress ceiling is listed as follow-up work.
