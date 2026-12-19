# Security policy

## Reporting a vulnerability

Please open a [private security advisory](https://github.com/FerGabSouza/quality-engineering-architecture-lab/security/advisories/new) instead of a public issue. Expect a first answer within 5 business days.

## Scope and design notes

This is a test lab. The system under test is not meant to be deployed publicly.

- **Test-only endpoints** (`/__test/*`) reset data and change stock. They exist only when `ENABLE_TEST_ENDPOINTS=true`, which docker compose sets for the local stack. Never enable it elsewhere.
- **Secrets:** see [docs/security/secrets.md](docs/security/secrets.md). Locally, credentials can live in an OpenBao/Vault KV store (`make vault`) and reach the suites as environment variables; `.env` is git-ignored and written with mode 600. In CI they come from repository secrets, with local-only defaults as fallback. Every push scans the full git history with gitleaks. The Restful Booker and The Internet credentials in the suites are the public values published by those demo apps.
- **Dependencies** are updated weekly by Dependabot; CodeQL scans JavaScript/TypeScript, Java, Python and workflow files.
- **Load testing:** performance tools must only target the local stack or environments you are authorised to load. No script in this repository points at a public host by default.
