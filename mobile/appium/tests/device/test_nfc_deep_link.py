"""End-to-end handoff: a URI read from an NFC tag opens the product in the app.

The tag is simulated (lab_nfc); the deep link is delivered with Appium's mobile:deepLink,
which is what Android does after dispatching an NDEF_DISCOVERED intent. A physical tag
tap is covered separately by nfc/tests/hardware and manual checks.
"""

import sys
from pathlib import Path

import allure
import pytest

from lab_mobile.deep_links import open_deep_link
from lab_mobile.screens.catalog import ProductScreen

sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "nfc"))
from lab_nfc.ndef import encode_message, uri_record  # noqa: E402
from lab_nfc.reader import SimulatedReader, SimulatedTag, TagService  # noqa: E402
from lab_nfc.type2 import build_memory  # noqa: E402

pytestmark = [pytest.mark.device, allure.feature("NFC to mobile handoff")]


def test_product_link_from_tag_opens_product_details(driver):
    tag = SimulatedTag(build_memory(encode_message([uri_record("mydemoapprn://product-details/1")])))
    link = TagService(SimulatedReader(tag)).read_product_link()

    open_deep_link(driver, link.uri)

    assert ProductScreen(driver).wait_until_loaded().price().startswith("$")
