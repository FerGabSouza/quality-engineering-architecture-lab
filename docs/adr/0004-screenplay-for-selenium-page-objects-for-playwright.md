# 0004 — Screenplay for Selenium, page objects for Playwright

## Context

Both suites drive the same storefront. Page Object Model is the default choice; Screenplay is often mentioned but rarely justified.

## Decision

- **Playwright** uses page objects plus Playwright fixtures (`signedIn`, `sut`). Playwright locators already auto-wait, so the page object only names locators and composes actions; a further layer would add indirection without removing code.
- **Selenium** uses a small Screenplay implementation (`Actor`, `Task`, `Question`, `BrowseTheWeb`, about 150 lines) instead of pulling in Serenity. Selenium has no auto-waiting, so every interaction goes through one ability that owns explicit waits; tasks such as `AddToCart.units(2, "...")` wait for the badge to change, which removes a whole class of timing flakiness from the step definitions.
- Implicit waits are set to zero; only explicit waits are used.

## Consequences

- Cucumber steps read like the feature file (`actor.attemptsTo(Login.as(...))`).
- A team new to Screenplay needs a short introduction; the implementation is small enough to read in one sitting.
