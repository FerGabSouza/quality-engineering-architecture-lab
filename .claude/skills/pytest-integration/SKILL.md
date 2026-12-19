---
name: pytest-integration
description: Conventions and review checklist for the pytest integration suite (PostgreSQL, MongoDB, RabbitMQ, resilience and chaos) in integration/. Use when writing, changing or reviewing those tests.
---
# pytest integration

`integration/` checks what API tests cannot see: rows in PostgreSQL, documents in MongoDB, messages in RabbitMQ, and behaviour when dependencies fail.

## Structure

- `lab_integration/settings.py`: connection settings from env vars (passwords from the vault or CI secrets).
- `lab_integration/shop.py`: thin API client. `waiting.py`: `eventually(fn, timeout)` for asynchronous outcomes.
- `tests/conftest.py`: fixtures `pg`, `mongo`, `rabbit_channel`, `shop`, `compose` (chaos only).
- Markers: `smoke`, `database`, `messaging`, `chaos` (registered; `--strict-markers` is on).

## Rules

1. Asynchronous results (worker writes, DLQ) are awaited with `eventually`, never `time.sleep`.
2. Each test creates its own order or message ids (uuid). Assertions filter by those ids.
3. Chaos tests restore what they stop in a `finally` or fixture teardown and run only with `CHAOS=1`.
4. Assert on the contract between components (row values, message headers, queue names), not on log text.
5. Parametrize boundaries and malformed inputs with `pytest.mark.parametrize` and readable ids.

## Run

```bash
cd integration && .venv/bin/pytest -q            # chaos skipped
CHAOS=1 .venv/bin/pytest -q -m chaos
```

## Review checklist

- [ ] No sleeps; deadlines on every wait
- [ ] Unique data per test, works in any order
- [ ] Chaos tests restore the stack
- [ ] Markers registered and set
