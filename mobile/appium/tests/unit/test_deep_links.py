import sys
from pathlib import Path

import allure
import pytest

from lab_mobile.deep_links import open_deep_link

# The NFC module is a sibling package in the monorepo.
sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "nfc"))
from lab_nfc.ndef import encode_message, uri_record  # noqa: E402
from lab_nfc.reader import SimulatedReader, SimulatedTag, TagService  # noqa: E402
from lab_nfc.type2 import build_memory  # noqa: E402

pytestmark = allure.feature("NFC to mobile handoff")


class RecordingDriver:
    def __init__(self, platform: str) -> None:
        self.capabilities = {"platformName": platform}
        self.scripts: list[tuple[str, dict]] = []

    def execute_script(self, script: str, args: dict) -> None:
        self.scripts.append((script, args))


@pytest.mark.parametrize(
    ("platform", "expected_args"),
    [
        ("Android", {"url": "mydemoapprn://product-details/1", "package": "com.saucelabs.mydemoapp.rn"}),
        ("iOS", {"url": "mydemoapprn://product-details/1"}),
    ],
)
def test_deep_link_uses_the_platform_specific_appium_command(platform, expected_args):
    driver = RecordingDriver(platform)
    open_deep_link(driver, "mydemoapprn://product-details/1")
    assert driver.scripts == [("mobile: deepLink", expected_args)]


def test_link_read_from_a_simulated_tag_is_handed_to_the_app():
    tag = SimulatedTag(build_memory(encode_message([uri_record("mydemoapprn://product-details/2")])))
    link = TagService(SimulatedReader(tag), sleep=lambda _: None).read_product_link()

    driver = RecordingDriver("Android")
    open_deep_link(driver, link.uri)

    assert link.product_id == 2
    assert driver.scripts[0][1]["url"] == "mydemoapprn://product-details/2"
