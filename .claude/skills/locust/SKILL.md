---
name: locust
description: Conventions and review checklist for the Locust load test in performance/locust. Use when changing locustfile.py, its load shape or its gate.
---
# Locust

`performance/locust/locustfile.py` defines the shop user (browse, login, order), a step load shape (`STEP_USERS`, `STEPS`, `STEP_SECONDS`, `HOLD_SECONDS`) and a quality gate hook that fails the run when `fail_ratio > 1%` or p95 > 800 ms. `run.sh` runs the pinned `locustio/locust` image as the invoking user and writes CSV + HTML to `reports/raw/locust`.

## Rules

1. Name requests with `name=` so dynamic ids do not explode the statistics table.
2. Use `catch_response=True` and mark business failures (`response.failure(...)`) explicitly.
3. Credentials from `LAB_USER_PASSWORD`; never in the file.
4. Shape changes keep the step structure readable: users per step, number of steps, seconds per step.
5. Gate thresholds change only with baseline numbers.
6. Local or authorised targets only.

## Run

```bash
performance/locust/run.sh
STEP_USERS=20 STEPS=5 performance/locust/run.sh
```

## Review checklist

- [ ] Requests named; business failures marked
- [ ] No credentials in code
- [ ] Gate and shape changes justified
