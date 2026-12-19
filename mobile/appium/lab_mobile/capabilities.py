"""Builds Appium options per platform from the environment.

Android is the executed target. iOS options are prepared so the same screens and tests
can run on a simulator once a macOS runner and the .app build are available.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from appium.options.android import UiAutomator2Options
from appium.options.common.base import AppiumOptions
from appium.options.ios import XCUITestOptions

APP_DIR = Path(__file__).resolve().parent.parent / "apps"
ANDROID_PACKAGE = "com.saucelabs.mydemoapp.rn"


@dataclass(frozen=True)
class DeviceConfig:
    platform: str
    device_name: str
    platform_version: str | None
    app: str
    udid: str | None = None
    new_command_timeout: int = 120

    @classmethod
    def from_env(cls, env: dict[str, str] | None = None) -> DeviceConfig:
        env = dict(os.environ if env is None else env)
        platform = env.get("MOBILE_PLATFORM", "android").lower()
        if platform not in ("android", "ios"):
            raise ValueError(f"Unsupported MOBILE_PLATFORM {platform!r}; expected android or ios")
        default_app = APP_DIR / ("my-demo-app.apk" if platform == "android" else "MyDemoApp.app")
        return cls(
            platform=platform,
            device_name=env.get("DEVICE_NAME", "Android Emulator" if platform == "android" else "iPhone 15"),
            platform_version=env.get("PLATFORM_VERSION"),
            app=env.get("APP_PATH", str(default_app)),
            udid=env.get("DEVICE_UDID"),
        )


def build_options(config: DeviceConfig) -> AppiumOptions:
    options: AppiumOptions
    if config.platform == "android":
        options = UiAutomator2Options()
        options.app_wait_activity = "*"
        options.auto_grant_permissions = True
    else:
        options = XCUITestOptions()
        options.auto_accept_alerts = True
    options.device_name = config.device_name
    options.app = config.app
    options.new_command_timeout = config.new_command_timeout
    options.no_reset = False
    if config.platform_version:
        options.platform_version = config.platform_version
    if config.udid:
        options.udid = config.udid
    return options
