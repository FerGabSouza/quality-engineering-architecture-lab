# 0013: Credentials from a vault locally and from repository secrets in CI

## Context

The lab has four credentials (test user password, token signing key, PostgreSQL and RabbitMQ passwords). Hard-coding them would teach the wrong habit, and the suites must also run against shared environments where the values are real. At the same time a fresh clone must work with one command.

## Decision

- Every component reads credentials from environment variables only.
- `docker-compose.yml` keeps documented local-only defaults so `make up` works without setup.
- For anything beyond that, an OpenBao dev server (compose profile `vault`, Vault-compatible API) stores generated values at `secret/qe-lab/local`. `scripts/secrets/vault.sh` seeds, rotates, exports them to a mode-600 `.env`, or injects them into one command without touching disk. A shared Vault works by changing `VAULT_ADDR` and `VAULT_TOKEN`.
- In GitHub Actions the reusable suite workflow maps repository secrets to the same variable names, falling back to the local defaults so forks still run.
- gitleaks scans the full git history in CI. Report attachments that carry credentials are filtered (REST Assured `/auth` calls) or masked (Karate log modifier).

## Consequences

- Rotating means recreating the database volumes, because PostgreSQL and RabbitMQ only read the password on first start.
- Dev mode is in-memory: the vault is empty after a restart and must be seeded again. Acceptable for a lab; a real setup needs a storage backend and short-lived tokens.
- Playwright traces of failed tests may contain a typed password. Traces are kept only on failure, and artifacts with real secrets must stay private.
