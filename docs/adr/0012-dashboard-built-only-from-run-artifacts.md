# 0012: Dashboard built only from run artifacts

## Decision

- `reports/dashboard/build_dashboard.py` reads JUnit XML, k6 summaries, JMeter `statistics.json`, Locust CSV and Pact files from `reports/raw/`. It never contains numbers of its own.
- A suite without results is left out of the totals and listed as "not run in this build", never counted as 0 failures.
- History is appended to `history.json`, which CI fetches from the published GitHub Pages site before each build, so trends come from real runs.
- Native reports (Playwright, Karate, Robot, k6, JMeter, Locust, optional merged Allure) are copied next to the dashboard and linked.

## Consequences

- The first published dashboard has a single history point; trends appear after further runs.
