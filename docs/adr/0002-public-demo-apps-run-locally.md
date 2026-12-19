# 0002 — Public demo apps run as local containers

## Context

The brief suggested SauceDemo, The Internet, Restful Booker, JSONPlaceholder and Swagger Petstore. These are shared public services: availability is outside our control, data is shared with every other visitor, and load testing them without permission is not acceptable. The environment where this lab was built also had no outbound access to those hosts.

## Decision

- **The Internet** and **Restful Booker** run from their published Docker images under the compose profile `demo-apps`. Robot Framework and REST Assured target the local copies by default.
- Suites keep an environment switch (`TARGET_ENV=public`, `--variable BASE_URL:`, Playwright project `public-saucedemo`) for functional checks against the public sites. These are opt-in and never part of the default run.
- **SauceDemo** has no official image, so it is covered by a small opt-in Playwright project only.
- **JSONPlaceholder** and **Petstore** are not used: the local `shop-api` covers the same techniques (REST, OpenAPI) with behaviour we control. Adding them would only increase the stack.
- No performance test targets a public host. Performance tools only point at `localhost` or a URL passed explicitly.

## Consequences

- Default runs are deterministic and do not depend on third-party uptime.
- The public SauceDemo project and `TARGET_ENV=public` paths were not executed in the build environment (hosts blocked). The audit says so.
