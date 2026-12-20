# 0013: Credentials from a vault locally and from repository secrets in CI

## Context

The lab has four credentials of its own (test user password, token signing key, PostgreSQL and RabbitMQ passwords) plus the passwords of two demo apps. Hard-coding them would teach the wrong habit, and the suites must also run against shared environments where the values are real. At the same time a fresh clone must work with one command.

## Decision

- Every component reads credentials from environment variables only.
- No defaults anywhere: `docker-compose.yml` uses `${VAR:?}`, the API config, test helpers and load scripts fail with a message that points to `make vault`. (Revised: the first version kept documented local defaults; they were removed so the repository holds no credential at all.)
- For anything beyond that, an OpenBao dev server (compose profile `vault`, Vault-compatible API) stores generated values at `secret/qe-lab/local`. `scripts/secrets/vault.sh` seeds, rotates, exports them to a mode-600 `.env`, or injects them into one command without touching disk. A shared Vault works by changing `VAULT_ADDR` and `VAULT_TOKEN`.
- In GitHub Actions the reusable suite workflow maps GitHub Secrets to the same variable names, with no fallback. A first step fails the job and names any missing secret.
- gitleaks scans the full git history in CI. Report attachments that carry credentials are filtered (REST Assured `/auth` calls) or masked (Karate log modifier).

## Consequences

- A fresh clone needs `make vault` (one command) before `make up`. CI needs the secrets created once in the repository settings, for Actions and for Dependabot. Pull requests from forks get no secrets, so their stack jobs fail at the secrets check.

- Rotating means recreating the database volumes, because PostgreSQL and RabbitMQ only read the password on first start.
- Dev mode is in-memory: the vault is empty after a restart and must be seeded again. Acceptable for a lab; a real setup needs a storage backend and short-lived tokens.
- Playwright traces of failed tests may contain a typed password. Traces are kept only on failure, and artifacts with real secrets must stay private.
