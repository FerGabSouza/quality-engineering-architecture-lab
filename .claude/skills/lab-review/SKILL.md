---
name: lab-review
description: Code review for this repository. Maps the changed files to the framework skills, applies their checklists and runs the matching linters and suites. Use before every commit or pull request, or when asked to review a change here.
---

# Lab review

Run this before committing. It reviews the change against the conventions of each framework it touches.

## Steps

1. **Scope.** Run `scripts/review/changed-areas.sh` (or `scripts/review/changed-areas.sh origin/main` for a whole branch). It prints the skills that apply and the files behind each one.
2. **Load the skills.** For every skill listed, read `.claude/skills/<skill>/SKILL.md`. Apply its rules and its review checklist to the listed files only. `shared-data-and-sut` means the system under test or shared data changed: also check `test-data/README.md` ownership and the contracts skill.
3. **Static checks.** Run what the touched areas need:
   - JS/TS: `npm run lint && npm run typecheck`
   - Python: `ruff check . && ruff format --check .`
   - Java: `mvn -B -q test-compile`
   - Workflows: `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:1.7.12`
   - Secrets: `make secrets-scan`
4. **Tests.** Run the smoke subset of each touched suite (commands in each skill). Run the full suite when the change is in shared code, the SUT or `test-data`.
5. **Cross-cutting checks** for every change:
   - no fixed sleeps, no disabled or skipped tests without an issue reference (ADR 0010)
   - no credentials or tokens in code, fixtures or report attachments
   - tests own their data and pass twice in a row
   - load tests target only local or authorised hosts
   - docs updated when behaviour, commands or architecture change (README, README.pt-BR, ADR)
6. **Report.** Write findings grouped by severity:
   - **Blocker**: wrong behaviour, flaky by design, secret exposure, broken contract
   - **Should fix**: convention breaks from the skill checklists
   - **Nit**: naming, wording
   Each finding names the file and line and the rule it breaks. If there is nothing to report, say which skills and checks were applied.

7. **Record.** When there are no blockers, stage the final change and run `scripts/review/mark-reviewed.sh`. A Claude Code hook (`.claude/settings.json`) blocks `git commit` while the staged diff differs from the reviewed one.

Do not fix anything during the review unless asked; list the findings first.
