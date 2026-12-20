# CI pipeline

Every framework has its own workflow file. `ci.yml` calls the ones affected by a change, then builds one dashboard and one gate. Each framework workflow can also be started alone from the Actions tab (`workflow_dispatch`, with a `smoke` option).

```mermaid
flowchart LR
  T{{PR · push main · manual}} --> CH[changes<br/>paths-filter]
  T --> SA[static analysis<br/>gitleaks · ESLint · Prettier · tsc · Ruff · mvn compile · actionlint]
  CH --> VT[vitest.yml]
  CH -->|nfc changed| NF[nfc.yml]
  CH -->|mobile changed| AM[appium.yml]
  CH -->|api changed| RA[rest-assured.yml]
  CH -->|api changed| KA[karate.yml]
  CH -->|api changed| PA[playwright-api.yml]
  CH -->|contracts changed| CO[contracts.yml]
  CH -->|web changed| PW[playwright-web.yml<br/>chromium · firefox · webkit · a11y · visual]
  CH -->|web changed| SE[selenium.yml<br/>chrome · firefox]
  CH -->|web changed| RO[robot-framework.yml]
  CH -->|integration changed| IN[integration.yml<br/>chaos on main]
  CH -->|perf or SUT changed| K6[k6.yml smoke]
  VT & NF & AM & RA & KA & PA & CO & PW & SE & RO & IN & K6 & SA --> REP[report<br/>dashboard artifact]
  VT & NF & AM & RA & KA & PA & CO & PW & SE & RO & IN & K6 & SA --> GATE[gate]
  REP -->|main| PAGES[GitHub Pages]
```

All framework workflows go through the reusable `_suite.yml`, which:

1. installs only the toolchain the suite needs (Node, Java, Python, with caches keyed on lockfiles);
2. starts the docker compose stack when needed and waits for every health check;
3. runs the suite and writes a results table to the job summary;
4. uploads two artifacts, kept for 14 days:
   - `report-<suite>`: what a person opens. The native HTML report (Playwright, Cucumber, Karate, Robot, k6, JMeter, Locust) and a single-file Allure report when the suite writes Allure results;
   - `results-<suite>`: raw JUnit/JSON/CSV that the dashboard job reads.

## Downloading a report

Actions tab > pick a run > **Artifacts** at the bottom of the summary page > `report-<suite>`. Or from the command line:

```bash
gh run download <run-id> --pattern 'report-*'
```

The consolidated dashboard is the `quality-dashboard` artifact and, for `main`, GitHub Pages.

## Workflows

| Workflow | Runs on its own | Called by |
|---|---|---|
| `vitest.yml` | manual | CI (always) |
| `rest-assured.yml`, `karate.yml`, `playwright-api.yml` | manual | CI when `api/`, the SUT or shared data change |
| `contracts.yml` | manual | CI when `contracts/` or the SUT change |
| `playwright-web.yml`, `selenium.yml`, `robot-framework.yml` | manual | CI when `web/` or the SUT change |
| `integration.yml` | manual (chaos option) | CI when `integration/` or the SUT change |
| `nfc.yml` | manual | CI when `nfc/` changes |
| `appium.yml` | manual (emulator option, not validated on hosted runners yet) | CI unit tests when `mobile/` or `nfc/` change |
| `k6.yml` | manual (profile option) | CI smoke; `performance.yml` |
| `jmeter.yml`, `locust.yml` | manual | `performance.yml` |
| `performance.yml` | weekly, manual | |
| `codeql.yml` | push, PR, weekly | |
| `sonarcloud.yml` | push, PR | needs the `SONAR_TOKEN` secret |

Jobs that start the stack need the GitHub Secrets listed in [docs/security/secrets.md](../security/secrets.md); a missing one fails the job at its first step with the key name.

Badges in the README show the status of CI, Performance, CodeQL and SonarCloud. A framework workflow called from CI reports inside the CI run, so its own badge would only reflect manual runs; that is why there are no per-framework badges.
