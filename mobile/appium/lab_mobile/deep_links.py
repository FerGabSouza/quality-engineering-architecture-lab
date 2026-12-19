"""Opens app deep links the way the OS does after an NFC tag or QR code is read."""

from __future__ import annotations

from .capabilities import ANDROID_PACKAGE


def open_deep_link(driver, url: str) -> None:
    platform = driver.capabilities.get("platformName", "").lower()
    if platform == "android":
        driver.execute_script("mobile: deepLink", {"url": url, "package": ANDROID_PACKAGE})
    else:
        driver.execute_script("mobile: deepLink", {"url": url})
