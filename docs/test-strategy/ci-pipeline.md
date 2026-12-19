# CI pipeline

```mermaid
flowchart LR
  T{{PR · push main · manual}} --> CH[changes<br/>paths-filter]
  T --> SA[static analysis<br/>ESLint · Prettier · tsc · Ruff · mvn compile · actionlint]
  CH --> UN[unit matrix<br/>shop-api · storefront · nfc · mobile]
  CH -->|api changed| AJ[api-jvm matrix<br/>REST Assured · Karate]
  CH -->|api changed| AP[Playwright API]
  CH -->|contracts changed| CO[contracts]
  CH -->|web changed| WP[Playwright matrix<br/>chromium · firefox · webkit · a11y]
  CH -->|web changed| VI[visual in container]
  CH -->|web changed| SE[Selenium matrix<br/>chrome · firefox]
  CH -->|web changed| RO[Robot]
  CH -->|integration changed| IN[integration<br/>chaos on main]
  CH -->|perf or SUT changed| K6[k6 smoke gate]
  UN & AJ & AP & CO & WP & VI & SE & RO & IN & K6 & SA --> REP[report<br/>dashboard artifact]
  UN & AJ & AP & CO & WP & VI & SE & RO & IN & K6 & SA --> GATE[gate]
  REP -->|main| PAGES[GitHub Pages]
```

Other workflows:

| Workflow | Trigger | Purpose |
|---|---|---|
| `performance.yml` | weekly, manual (profile input) | k6 load/stress/spike/soak, JMeter, Locust |
| `codeql.yml` | push, PR, weekly | JS/TS, Java, Python and Actions analysis |
| `sonarcloud.yml` | push, PR | coverage + quality gate (needs `SONAR_TOKEN`) |
| `mobile.yml` | manual | Android emulator + Appium (not yet validated on hosted runners) |

Badges in the README point at these workflows and reflect their real status once the repository is on GitHub.
