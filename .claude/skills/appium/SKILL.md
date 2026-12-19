---
name: appium
description: Conventions and review checklist for the Appium module in mobile/appium (Android, iOS-ready capabilities, deep links, NFC handoff). Use when writing, changing or reviewing mobile tests.
---
# Appium

`mobile/appium` targets the Sauce Labs My Demo App (React Native). Device tests need an emulator or device; unit tests run anywhere.

## Structure

- `lab_mobile/capabilities.py`: capability builders per platform (UiAutomator2, XCUITest). Values from env vars (`MOBILE_PLATFORM`, `APP_PATH`, `DEVICE_NAME`, `DEVICE_UDID`, `PLATFORM_VERSION`).
- `lab_mobile/deep_links.py`: deep-link builder shared with the NFC payload rules.
- `lab_mobile/screens/`: screen objects (`base.py`, `catalog.py`) using accessibility ids taken from the app source.
- `tests/unit`: capabilities and deep links. `tests/device`: marked `device`, skipped when Appium is not reachable.
- `scripts/download-demo-app.sh`: pinned APK download.

## Rules

1. Locate by accessibility id first; resource-id or XPath only with a comment.
2. Waits through `WebDriverWait` in the screen base class. No `sleep`.
3. Platform differences go into capabilities or screen methods, never `if platform` in a test.
4. Device tests are skipped, not failed, when no device is available, and are never reported as executed.
5. The emulator workflow (`appium.yml`, `emulator=true`) is manual; keep it that way until it is validated on hosted runners.

## Run

```bash
cd mobile/appium && .venv/bin/pytest -m "not device"
```

## Review checklist

- [ ] Accessibility ids used; waits in the base screen
- [ ] No platform branching in tests
- [ ] Device tests correctly marked and skipped without hardware
