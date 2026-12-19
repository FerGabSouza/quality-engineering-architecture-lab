---
name: playwright
description: Conventions and review checklist for Playwright code in web/playwright (E2E, cross-browser, axe-core, visual) and api/playwright-api. Use when writing, changing or reviewing Playwright tests.
---
# Playwright

Two projects share the toolchain: `web/playwright` (browser tests against the storefront served by shop-api) and `api/playwright-api` (request-context tests against the API).

## Structure

- Page objects live in `web/playwright/pages/` (`LoginPage`, `ShopPage`, `ConfirmationPage`). They expose user intentions (`login(user)`, `addToCart(name)`), not raw locators. Assertions stay in specs, except `expectLoaded()`-style guards.
- Fixtures in `web/playwright/fixtures/test.ts` build page objects and the logged-in state. New shared setup goes there, not in `beforeEach` copies.
- API tests use `ShopClient` from `api/playwright-api/tests/fixtures.ts`. Add methods there instead of calling `request.post` in a spec.
- Projects: `chromium`, `firefox`, `webkit`, `mobile-chrome` (smoke only), `accessibility`, `visual`, `public-saucedemo` (never in CI).

## Rules

1. Locators: `getByRole`, `getByLabel`, `getByTestId` in that order. No CSS chains or XPath unless the page offers nothing else; leave a comment saying why.
2. No `waitForTimeout`. Use web-first assertions (`await expect(locator).toBeVisible()`) or `expect.poll`.
3. Tests own their data. Products that change stock are claimed in `test-data/README.md` (Playwright E2E owns product 7, the API concurrency test owns product 5).
4. Tag with `@smoke` or `@regression` in the title. Smoke must stay under a minute on one browser.
5. Network stubs (`page.route`) only for failure modes the real stack cannot produce on demand (500 from the order API, slow responses). Everything else hits the real API.
6. Accessibility: `AxeBuilder` with the `wcag2a`, `wcag2aa` tags. Do not disable a rule to make a test pass; record a known issue with a link instead.
7. Visual baselines are generated only inside `mcr.microsoft.com/playwright:v1.63.0-noble` (`--update-snapshots`). Never commit baselines rendered on a laptop.
8. `@playwright/test` and the root `overrides.playwright-core` must stay on the same version.

## Run

```bash
cd web/playwright && npx playwright test --project=chromium
npx playwright test -c api/playwright-api
```

## Review checklist

- [ ] No fixed sleeps, no `force: true` clicks without a comment
- [ ] Locator strategy follows rule 1
- [ ] Data ownership respected; test passes when run twice in a row and in parallel
- [ ] New page-object methods describe behaviour, return nothing or another page object
- [ ] Tags present; smoke budget kept
- [ ] Visual or a11y changes justified in the PR description
