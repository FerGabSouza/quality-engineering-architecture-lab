# Secrets

The lab has four credentials. None of them protect real data, but they are handled as if they did, so the same setup works when the suites point at a shared environment.

| Key | Used by |
|---|---|
| `LAB_USER_PASSWORD` | password of the seeded shop users; every suite that logs in |
| `TOKEN_SECRET` | HMAC key the shop API signs access tokens with |
| `POSTGRES_PASSWORD` | PostgreSQL user `lab` (API, worker, integration tests) |
| `RABBITMQ_DEFAULT_PASS` | RabbitMQ user `lab` (API, worker, integration tests) |

## Where they live

**Local, zero setup.** `docker-compose.yml` has local-only defaults so `make up` works on a fresh clone. They are documented values, not secrets.

**Local, with the vault.** [OpenBao](https://openbao.org) (the open-source fork of HashiCorp Vault, same API and CLI) runs as the `vault` compose profile:

```bash
make vault                                  # start it, generate random values once, write .env
docker compose down -v && make up           # recreate the databases with the new passwords
scripts/secrets/vault.sh exec -- make api   # run any command with the values in its environment only
scripts/secrets/vault.sh show               # list keys and version, never values
scripts/secrets/vault.sh seed --rotate      # rotate everything
```

The values are generated with Python's `secrets` module and stored at `secret/qe-lab/local` (KV v2). `.env` is git-ignored and written with mode 600; `exec` avoids writing anything to disk. To use a shared Vault instead of the container, set `VAULT_ADDR`, `VAULT_TOKEN` and, if needed, `VAULT_SECRET_PATH`.

Dev mode keeps data in memory, so the vault starts empty after a restart. That is deliberate for a lab; a shared server would use a storage backend and short-lived tokens instead of the root token.

**CI.** The reusable suite workflow reads the four keys from repository secrets (Settings > Secrets and variables > Actions). When a secret is not set, it falls back to the local default, so forks and pull requests from forks still run. GitHub masks secret values in logs.

## Guard rails

- gitleaks scans the full git history in the static-analysis job and with `make secrets-scan`.
- Test code reads credentials from the environment only (`Environment.java`, `karate-config.js`, `fixtures.ts`, `settings.py`). Hard-coded credentials are limited to the public demo apps.
- Reports are downloadable artifacts, so they must not carry credentials. REST Assured leaves `/auth` calls out of Allure (`RedactingAllureFilter`), Karate masks passwords, access tokens and `Authorization` headers in its logs (`SecretMasker`). A run with vault-generated values was checked with `grep` over both report folders: the password did not appear.
- Playwright keeps traces only for failed tests (`retain-on-failure`). A trace of a failed login contains the typed password, so set real secrets only in environments whose artifacts are private.
