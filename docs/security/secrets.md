# Secrets

No password, token or signing key is stored in this repository, not even for the local stack. Every component reads them from environment variables and stops with a clear message when one is missing (`LAB_USER_PASSWORD is not set: run make vault ...`).

| Key | Used by | Value |
|---|---|---|
| `LAB_USER_PASSWORD` | password of the seeded shop users; every suite that logs in | random, 12+ URL-safe characters |
| `TOKEN_SECRET` | HMAC key the shop API signs access tokens with | random, 32+ characters |
| `POSTGRES_PASSWORD` | PostgreSQL user `lab` (API, worker, integration tests) | random, URL-safe |
| `RABBITMQ_DEFAULT_PASS` | RabbitMQ user `lab` (API, worker, integration tests) | random, URL-safe |
| `THE_INTERNET_PASSWORD` | Robot Framework login against The Internet demo app | the password that demo app publishes on its login page |
| `BOOKER_ADMIN_PASSWORD` | REST Assured auth against Restful Booker | the admin password from the Restful Booker docs |
| `SAUCEDEMO_PASSWORD` | optional public SauceDemo spec in Playwright | the password shown on the SauceDemo login page |
| `SONAR_TOKEN` | SonarCloud analysis (CI only) | token from sonarcloud.io |

URL-safe means letters, digits, `-` and `_`: the PostgreSQL and RabbitMQ passwords are embedded in connection URLs.

## Where they live

**Local: the vault.** [OpenBao](https://openbao.org) (the open-source fork of HashiCorp Vault, same API and CLI) runs as the `vault` compose profile:

```bash
make vault                                  # start it, generate the random values once, ask for the demo-app ones, write .env
make up                                     # compose reads .env
scripts/secrets/vault.sh exec -- make api   # run any command with the values in its environment only
scripts/secrets/vault.sh show               # list keys and version, never values
scripts/secrets/vault.sh seed --rotate      # rotate everything, then docker compose down -v && make up
```

`make vault` generates the four lab values with Python's `secrets` module. The demo-app passwords are read from the environment or asked for once without echo. Everything is stored at `secret/qe-lab/local` (KV v2). The dev root token is random, kept in the git-ignored `.vault-token` (mode 600). `.env` is git-ignored and written with mode 600; `exec` avoids writing anything to disk. To use a shared Vault instead of the container, set `VAULT_ADDR`, `VAULT_TOKEN` and, if needed, `VAULT_SECRET_PATH`.

Without the vault, copy `.env.example` to `.env` and fill it in by hand. `docker compose` refuses to start while a required value is empty.

Dev mode keeps data in memory, so the vault starts empty after a restart. That is deliberate for a lab; a shared server would use a storage backend and short-lived tokens instead of the root token.

**CI: GitHub Secrets.** Create every key of the table (except `SAUCEDEMO_PASSWORD`, which is optional) in Settings > Secrets and variables > Actions > Repository secrets. Dependabot pull requests cannot read Actions secrets, so add the same keys under the Dependabot tab of that page. The reusable suite workflow maps them to environment variables, with no fallback, and a "Check required secrets" step fails the job and names the missing keys before anything starts. GitHub masks secret values in logs. Pull requests from forks get no secrets, so their stack jobs fail at that step; that is expected.

## Guard rails

- gitleaks scans the full git history in the static-analysis job and with `make secrets-scan`.
- Test code reads credentials from the environment only (`Environment.java`, `karate-config.js`, `fixtures.ts`, `settings.py`). No credential is hard-coded, including the public demo apps. The Pact consumer test uses the literal `example-password` against the Pact mock server only; the provider verification replaces it with `LAB_USER_PASSWORD`.
- Reports are downloadable artifacts, so they must not carry credentials. REST Assured leaves `/auth` calls out of Allure (`RedactingAllureFilter`), Karate masks passwords, access tokens and `Authorization` headers in its logs (`SecretMasker`). A run with vault-generated values was checked with `grep` over both report folders: the password did not appear.
- Playwright keeps traces only for failed tests (`retain-on-failure`). A trace of a failed login contains the typed password, so set real secrets only in environments whose artifacts are private.
