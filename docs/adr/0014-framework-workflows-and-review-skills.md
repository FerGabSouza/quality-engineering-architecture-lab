# 0014: One workflow per framework, and framework skills as the review standard

## Context

A single CI file with every suite inline made it hard to run one framework on demand and to find its report. Conventions per framework lived in people's heads and in scattered comments, so reviews were inconsistent.

## Decision

- Each framework has its own workflow with `workflow_call` and `workflow_dispatch`. `ci.yml` keeps the change detection, calls the affected workflows, builds one dashboard and applies one gate.
- `_suite.yml` stays the only place that sets up tools, starts the stack and uploads artifacts. Every suite publishes `report-<suite>` (native HTML plus single-file Allure) for people and `results-<suite>` for the dashboard.
- Conventions and review checklists per framework live in `.claude/skills/<framework>/SKILL.md`. `scripts/review/changed-areas.sh` maps changed paths to skills; the `lab-review` skill runs the review, and a Claude Code hook blocks commits whose staged diff was not reviewed.

## Consequences

- Per-framework badges are not shown: runs called from CI belong to the CI run, so a framework badge would reflect manual runs only.
- Reusable workflows nest two levels (`ci.yml` > framework > `_suite.yml`), within GitHub's limit.
- The skills are Markdown checklists, usable by human reviewers without any tool. They need maintenance like code: a convention that changes in code must change in its skill in the same pull request.
