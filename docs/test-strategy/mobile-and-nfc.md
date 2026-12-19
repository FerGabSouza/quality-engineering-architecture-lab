# Mobile and NFC

## What runs where

| Test | Needs | Executed in this repository's builds |
|---|---|---|
| `nfc/tests/unit`, `nfc/tests/integration` | Python only | Yes (simulated reader) |
| `nfc/tests/hardware` | USB reader (e.g. ACR122U) + NTAG21x tag, `NFC_READER` | No — skipped without hardware |
| `mobile/appium/tests/unit` | Python only | Yes |
| `mobile/appium/tests/device` | Appium 3 server, Android emulator/device, demo APK | No — skipped without Appium; `mobile.yml` is manual and unvalidated |
| iOS | macOS runner, Xcode, simulator build of the demo app | Options prepared (`MOBILE_PLATFORM=ios`), never executed |

## Running device tests locally

```bash
npm install -g appium@3 && appium driver install uiautomator2
mobile/appium/scripts/download-demo-app.sh        # Sauce Labs My Demo App (RN) v1.3.0
emulator -avd Pixel_7_API_34 &                     # or connect a device (DEVICE_UDID=...)
appium &
cd mobile/appium && pytest -m device
```

Locators are accessibility ids taken from the demo app's source (`src/config/translations/en.ts`), which the app maps to `accessibilityLabel` on Android and `testID` on iOS.

## NFC to app handoff

A tag carries an NDEF URI record such as `mydemoapprn://product-details/1`. On Android, the OS reads the tag and dispatches `NDEF_DISCOVERED` to the app that registered the scheme. The automated test reproduces the part we control: our `TagService` reads and validates the tag (simulated), then the URI is delivered with Appium's `mobile: deepLink`, and the product screen is asserted. The OS dispatch itself requires a physical tap and is covered by manual checks.

## Manual checklist with hardware

Not yet performed; record the date, reader, tag and phone model when it is.

1. With a reader attached, run `NFC_READER=usb:072f:2200 pytest -m hardware nfc/tests/hardware` (writes `labshop://product/7` and reads it back through `TagService`).
2. Write `mydemoapprn://product-details/1` to a tag and tap it on an Android phone with the demo app installed. Record whether Android opens the app directly or shows a chooser; the demo app does not declare an NFC intent filter, so the behaviour depends on how the OS handles the URI record.
3. Present a blank (unformatted) tag to the reader: `TagService` must raise `UnsupportedFormatError`.
4. Present a tag with `https://example.com/product/1`: `TagService` must raise `InvalidPayloadError`.
