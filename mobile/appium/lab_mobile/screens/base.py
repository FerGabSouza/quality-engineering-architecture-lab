from __future__ import annotations

from appium.webdriver.common.appiumby import AppiumBy
from selenium.webdriver.support import expected_conditions as ec
from selenium.webdriver.support.ui import WebDriverWait

# The demo app exposes the same identifiers as accessibilityLabel (Android) and testID (iOS),
# so accessibility ids work on both platforms. Values come from the app's en.ts translations.


class Screen:
    TIMEOUT = 15

    def __init__(self, driver) -> None:
        self.driver = driver

    def wait_for(self, accessibility_id: str):
        return WebDriverWait(self.driver, self.TIMEOUT).until(
            ec.visibility_of_element_located((AppiumBy.ACCESSIBILITY_ID, accessibility_id))
        )

    def tap(self, accessibility_id: str) -> None:
        self.wait_for(accessibility_id).click()

    def all(self, accessibility_id: str):
        self.wait_for(accessibility_id)
        return self.driver.find_elements(AppiumBy.ACCESSIBILITY_ID, accessibility_id)

    def is_platform(self, name: str) -> bool:
        return self.driver.capabilities.get("platformName", "").lower() == name
