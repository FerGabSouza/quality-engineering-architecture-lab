# 0009 — Visual baselines rendered in a pinned container

## Context

Screenshots differ between operating systems and font stacks. Baselines produced on a developer laptop fail on CI runners and teach the team to ignore visual tests.

## Decision

- Baselines are generated and compared only inside `mcr.microsoft.com/playwright:v1.63.0-noble` (`make visual`, CI `visual` job). `@playwright/test` is pinned to the same version, and Dependabot ignores its minor/major updates so code and image move together.
- Dynamic content (order id) is masked, not stubbed.
- Thresholds: `threshold: 0.05` per pixel and `maxDiffPixelRatio: 0.005`. A mutation check (changing the primary button colour) **passed** with Playwright's default `threshold: 0.2`; with the tighter values it fails as expected, and three repeated runs stayed stable.

## Consequences

- Updating baselines is a deliberate command in the container and shows up in review as image diffs.
