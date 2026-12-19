# 0010 — Flaky test policy

## Decision

1. **Prevent:** no fixed sleeps. Asynchronous outcomes are awaited with deadlines (Awaitility, Karate `retry until`, `expect.poll`, `tenacity`, Selenium explicit waits). Tests own their data (ADR 0006).
2. **Detect:** Playwright retries once in CI only. A test that passes on retry is reported as *flaky*, not as passed, and appears in the HTML/Allure reports. Other runners do not retry.
3. **Contain (team process; not automated in this repository yet):** a test confirmed flaky gets an issue and an owner. If it cannot be fixed within a day it is tagged `@quarantine` and moved to a non-blocking job, with the issue linked in the test. Quarantine has a two-week limit. No test is currently quarantined.
4. **Fix the cause:** timing (missing wait), data coupling, environment (resource limits), or a real race in the product. The last one is a bug, not a flaky test.

## Consequences

- The concurrency test in `api/playwright-api` checks a real race (overselling) deterministically: 12 parallel orders for 5 units must give exactly 5 confirmations.
