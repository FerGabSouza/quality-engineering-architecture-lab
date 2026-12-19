# Contributing

## Workflow

1. Branch from `main` (`feat/…`, `fix/…`, `test/…`, `docs/…`).
2. Run `make lint` and the suites your change touches (`make help` lists them).
3. Open a pull request. CI runs only the suites affected by the changed paths; `main` runs everything.
4. Commit messages: imperative subject under 72 characters, body explaining *why*. [Conventional Commits](https://www.conventionalcommits.org/) prefixes are welcome but not required.

## Conventions

- **Tests own their data.** Use builders/factories; if a test must change stock, claim a product in `test-data/README.md`.
- **No fixed sleeps.** Wait for a condition with a deadline (see ADR 0010).
- **Tags:** `smoke` for the minimal path that proves a deployment works, `regression` for the rest. Cucumber/Playwright/Robot use `@smoke`/`@regression`; JUnit uses `@Tag`.
- **Assertions name the business outcome**, not the implementation (`hasType("out-of-stock")`, not `body.type == "...409..."`).
- **API changes** start in `apps/shop-api/openapi.yaml`; then run `npm run export:schemas -w contracts`.
- **Visual baselines** are updated only in the Playwright container: `docker run ... npx playwright test --project=visual --update-snapshots`.
- New architectural choices get an ADR in `docs/adr/` (copy the structure of an existing one).

## Code style

Prettier + ESLint (TypeScript/JavaScript), Ruff (Python), standard Java conventions. CI enforces the first two and compiles the JVM modules.

## Versioning

The repository follows [Semantic Versioning](https://semver.org/) on the root `package.json` / `pom.xml` version and records changes in `CHANGELOG.md`. The SUT's API version is the `info.version` of its OpenAPI document; a breaking change there is a major version.
