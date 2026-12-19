"""Runs only with a physical reader and an NTAG21x tag on it, e.g.:

    NFC_READER=usb:072f:2200 pytest -m hardware nfc/tests/hardware

Not executed in CI. Results from this file are only reported when hardware was present.
"""

import os

import pytest

from lab_nfc.ndef import encode_message, uri_record
from lab_nfc.reader import TagService
from lab_nfc.type2 import extract_ndef

pytestmark = pytest.mark.hardware


class NfcpyReader:
    """Adapter from nfcpy to the TagReader protocol."""

    def __init__(self, path: str) -> None:
        import nfc  # imported lazily: optional dependency, needs USB access

        self.clf = nfc.ContactlessFrontend(path)

    def read_memory(self, timeout: float) -> bytes:
        import time

        from lab_nfc.errors import TagTimeoutError

        started = time.monotonic()
        tag = self.clf.connect(
            rdwr={"on-connect": lambda tag: False}, terminate=lambda: time.monotonic() - started > timeout
        )
        if tag is None:
            raise TagTimeoutError("no tag presented")
        # Type 2 READ returns 16 bytes (4 pages) per command.
        pages = 135  # NTAG215
        data = b"".join(bytes(tag.read(page)) for page in range(0, pages, 4))
        return data[: pages * 4]

    def write_uri(self, uri: str) -> None:
        import ndef as ndeflib

        tag = self.clf.connect(rdwr={"on-connect": lambda tag: False})
        tag.ndef.records = [ndeflib.UriRecord(uri)]


@pytest.fixture(scope="module")
def reader():
    device = NfcpyReader(os.environ["NFC_READER"])
    yield device
    device.clf.close()


def test_written_uri_is_read_back_through_the_application_service(reader):
    reader.write_uri("labshop://product/7")
    assert TagService(reader, timeout=5.0).read_product_link().product_id == 7


def test_tag_memory_contains_the_expected_ndef_message(reader):
    reader.write_uri("labshop://product/7")
    assert extract_ndef(reader.read_memory(5.0)) == encode_message([uri_record("labshop://product/7")])
