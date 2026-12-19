---
name: karate
description: Conventions and review checklist for the Karate API suite in api/karate. Use when writing, changing or reviewing .feature files, karate-config.js or Karate Java helpers.
---
# Karate

`api/karate` covers the shop API with Karate DSL, driven by the shared files in `test-data/`.

## Structure

- `karate-config.js`: base URL, timeouts, request-id header, `SecretMasker` log modifier, `labPassword` from `LAB_USER_PASSWORD`.
- `common/auth.feature`: called with `callonce` to get a token; exposes `authHeader`.
- `common/schemas.js`: reusable fuzzy-match schemas.
- `shop/{catalog,auth,orders}/*.feature`: scenarios. `KarateSuiteTest` runs everything in parallel and fails on any failed scenario.

## Rules

1. Authenticate through `common/auth.feature` and `configure headers = login.authHeader`. Never hard-code tokens or passwords.
2. Data variations in `Scenario Outline` with `Examples` read from `test-data/*.json` when the data is shared with other suites.
3. Prefer `match response == { ... }` with schema markers (`#string`, `#number`, `#regex`) over field-by-field checks.
4. Reuse with `call read(...)`; a block copied into two features is a finding.
5. Tags: `@smoke`, `@regression`; `@ignore` only with a comment naming the issue.
6. Keep `SecretMasker` configured; it masks passwords, access tokens and `Authorization` in logs and reports.

## Run

```bash
mvn -pl api/karate test
mvn -pl api/karate test -Dkarate.options.tags=@smoke
```

## Review checklist

- [ ] No duplicated setup; shared steps are called features
- [ ] Schema matching instead of exact payload copies
- [ ] Data shared with other suites read from `test-data`
- [ ] Tags set; suite green in parallel
