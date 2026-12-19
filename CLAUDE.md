# Working on this repository

Quality engineering lab: a controlled system under test (`apps/`) and test suites in many frameworks around it. Start with `README.md` and `docs/architecture/overview.md`.

## Commands

- `make help` lists every target. `make up` starts the stack; `make up-all` adds the demo apps and Selenium Grid.
- `make lint` before every commit. `scripts/run-all.sh` runs everything and builds the dashboard.
- Reset seed data with `curl -X POST localhost:3000/__test/reset` (test endpoints exist only in the local stack).

## Rules

- Each framework has a skill in `.claude/skills/<framework>/SKILL.md`. Read it before writing code in that area.
- Review before committing: run the `lab-review` skill (or the `code-reviewer` agent). A hook blocks `git commit` until the staged diff was reviewed.
- API shape changes start in `apps/shop-api/openapi.yaml` (see the contracts skill).
- Tests own their data; check `test-data/README.md` before touching stock.
- No fixed sleeps, no skipped or retried tests to get green (ADR 0010).
- Load tests only against the local stack or hosts the user authorised.
- Credentials come from the environment (vault, CI secrets); see `docs/security/secrets.md`.
- Keep `README.md` and `README.pt-BR.md` in sync.

## Agents

`.claude/agents/`: `code-reviewer`, `test-author`, `flaky-test-investigator`, `pipeline-maintainer`, `performance-analyst`.
