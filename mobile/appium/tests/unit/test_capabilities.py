import allure
import pytest

from lab_mobile.capabilities import DeviceConfig, build_options

pytestmark = allure.feature("Mobile configuration")


def caps_for(env: dict) -> dict:
    """Capabilities without the vendor prefix, which the client applies inconsistently across versions."""
    raw = build_options(DeviceConfig.from_env(env)).to_capabilities()
    return {key.removeprefix("appium:"): value for key, value in raw.items()}


def test_android_defaults_target_uiautomator2_on_an_emulator():
    caps = caps_for({})
    assert caps["platformName"] == "Android"
    assert caps["automationName"].lower() == "uiautomator2"
    assert caps["deviceName"] == "Android Emulator"
    assert caps["app"].endswith("apps/my-demo-app.apk")
    assert caps["autoGrantPermissions"] is True
    assert "platformVersion" not in caps


def test_ios_options_are_prepared_for_xcuitest():
    caps = caps_for({"MOBILE_PLATFORM": "ios", "PLATFORM_VERSION": "17.5", "APP_PATH": "/tmp/My.app"})
    assert caps["platformName"] == "iOS"
    assert caps["automationName"].lower() == "xcuitest"
    assert caps["platformVersion"] == "17.5"
    assert caps["app"] == "/tmp/My.app"


def test_real_device_is_selected_by_udid():
    caps = caps_for({"DEVICE_UDID": "R58M123ABC", "DEVICE_NAME": "Galaxy"})
    assert caps["udid"] == "R58M123ABC"
    assert caps["deviceName"] == "Galaxy"


def test_unknown_platform_is_rejected_early():
    with pytest.raises(ValueError, match="windows"):
        DeviceConfig.from_env({"MOBILE_PLATFORM": "windows"})
