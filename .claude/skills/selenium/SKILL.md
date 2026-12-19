---
name: selenium
description: Conventions and review checklist for the Selenium Grid + Cucumber suite (Screenplay) in web/selenium. Use when writing, changing or reviewing Selenium code or its feature files.
---
# Selenium (Screenplay + Cucumber)

`web/selenium` drives the storefront through Selenium Grid (`selenium-chrome` on 4444, `selenium-firefox` on 4445, compose profile `grid`).

## Structure

- `driver/Browser` is the strategy enum; `DriverFactory` creates a `RemoteWebDriver` from `SELENIUM_REMOTE_URL`. Tests never instantiate a driver directly.
- Screenplay layer in `screenplay/`: `core` (Actor, Task, Question, abilities), `tasks` (Login, AddToCart, Checkout), `questions` (TheStorefront), `ui` (StorefrontUi locators). Step definitions only compose tasks and ask questions.
- `steps/WebContext` is the per-scenario state injected by Cucumber's PicoContainer. `Hooks` opens and quits the browser and attaches a screenshot on failure.
- Features in `src/test/resources/features/{login,checkout}`.

## Rules

1. Locators live only in `ui/StorefrontUi`. A step definition with `By.` in it is a review finding.
2. Waits: explicit `WebDriverWait` inside interactions. No `Thread.sleep`, no implicit wait.
3. A Task does one business action and is named after it. A Question returns a value; assertions use AssertJ in the step.
4. Gherkin describes behaviour in the domain language (no clicks, no CSS). Use `Background` for shared preconditions and `Scenario Outline` + `Examples` for data variations.
5. `APP_BASE_URL` is the URL as seen from the Grid container (`http://shop-api:3000`), not from the host.
6. Each scenario gets a fresh browser session; no static WebDriver.

## Run

```bash
docker compose --profile grid up -d --wait
SELENIUM_REMOTE_URL=http://localhost:4444 APP_BASE_URL=http://shop-api:3000 mvn -pl web/selenium test -Dbrowser=chrome
```

## Review checklist

- [ ] No locators or waits outside the Screenplay `ui`/interaction layer
- [ ] New tasks/questions reusable and free of assertions
- [ ] Feature text readable by a non-developer; tags `@smoke`/`@regression` set
- [ ] Passes on both chrome and firefox
