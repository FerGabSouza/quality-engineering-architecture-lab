---
name: robot-framework
description: Conventions and review checklist for the Robot Framework suite in web/robot-framework. Use when writing, changing or reviewing .robot or .resource files.
---
# Robot Framework

`web/robot-framework` tests The Internet demo app, run locally from the `gprestes/the-internet` image (compose profile `demo-apps`, port 7080).

## Structure

- `resources/config.resource`: variables (URLs, browser, timeouts). Read from environment where a value differs per environment.
- `resources/pages/*.resource`: page keywords. Locators are variables in the page resource, not inline in tests.
- `tests/*.robot`: suites written with Robot's native BDD prefixes (`Given`/`When`/`Then`) over page keywords, plus templates for data-driven cases.

## Rules

1. Test cases read as behaviour: `Given the user is on the login page`, not `Click Element  id=login`.
2. One keyword, one responsibility. Business keywords call page keywords; page keywords call SeleniumLibrary.
3. Waits: `Wait Until Element Is Visible` / `Wait Until Page Contains` with the timeout from config. No `Sleep`.
4. Data-driven cases use `[Template]` with a readable table, not copy-pasted tests.
5. Tags: `smoke`, `regression`, plus a feature tag. CI filters smoke with `--include smoke`.
6. Credentials published by the demo app may stay in variables; anything else comes from the environment.

## Run

```bash
web/robot-framework/.venv/bin/robot --outputdir reports/raw/robot web/robot-framework/tests
```

## Review checklist

- [ ] No `Sleep`, no locators inside test cases
- [ ] Keywords documented with `[Documentation]` when not obvious
- [ ] Templates used for repeated data variations
- [ ] Tags set; suite passes with `--include smoke`
