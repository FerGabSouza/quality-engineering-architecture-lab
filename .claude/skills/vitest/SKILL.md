---
name: vitest
description: Conventions and review checklist for unit and component tests with Vitest in apps/shop-api and apps/storefront (MSW). Use when changing the system under test or its tests.
---
# Vitest (shop-api and storefront)

## shop-api

- Domain rules (`src/domain/pricing.ts`, `auth.ts`, `order-service.ts`) are pure or take ports; unit tests in `apps/shop-api/tests` use in-memory fakes from `tests/support`.
- Component tests start the Fastify app with fakes (`api.component.test.ts`) and call it through `app.inject`. No network, no Docker.
- Money is integer cents everywhere. A float in a price calculation is a finding.
- Errors are RFC 9457 problems with a stable `type` URI. New error cases add a type, a test and an OpenAPI response.

## storefront

- Plain ES modules in `apps/storefront/src`. Tests use jsdom and MSW (`tests/handlers.js`, `tests/setup.js`).
- MSW handlers return the same shapes as the OpenAPI document. When the API changes, update handlers in the same commit.
- Test through the DOM (roles, labels, visible text), not module internals.

## Rules

1. One behaviour per test; name it after the rule (`applies bulk discount from 10 units`).
2. Table-driven cases with `it.each` for rule boundaries (below, at and above the limit).
3. No sleeps; use `vi.useFakeTimers()` when time matters.
4. Coverage is a signal, not a target. New branches in domain code need a test.

## Run

```bash
npm run test -w apps/shop-api
npm run test -w apps/storefront
```

## Review checklist

- [ ] Boundaries covered with `it.each`
- [ ] MSW handlers in sync with OpenAPI
- [ ] Integer cents, problem types stable
- [ ] No real network in unit/component tests
