import os
import urllib.request

import pytest

APPIUM_URL = os.getenv("APPIUM_SERVER_URL", "http://127.0.0.1:4723")


def _appium_reachable() -> bool:
    try:
        with urllib.request.urlopen(f"{APPIUM_URL}/status", timeout=2) as response:
            return response.status == 200
    except OSError:
        return False


def pytest_collection_modifyitems(config, items):
    device_items = [item for item in items if "device" in item.keywords]
    if device_items and not _appium_reachable():
        skip = pytest.mark.skip(reason=f"no Appium server at {APPIUM_URL}; device tests need an emulator or device")
        for item in device_items:
            item.add_marker(skip)


@pytest.fixture
def driver():
    from appium import webdriver

    from lab_mobile.capabilities import DeviceConfig, build_options

    session = webdriver.Remote(APPIUM_URL, options=build_options(DeviceConfig.from_env()))
    yield session
    session.quit()
