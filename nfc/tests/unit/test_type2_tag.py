import allure
import pytest

from lab_nfc.errors import NdefFormatError, UnsupportedFormatError
from lab_nfc.ndef import encode_message, uri_record
from lab_nfc.type2 import CC_PAGE, DATA_START, NTAG215_DATA_BYTES, build_memory, extract_ndef

pytestmark = allure.feature("Type 2 tag memory")

MESSAGE = encode_message([uri_record("labshop://product/7")])


@pytest.mark.smoke
def test_formatted_ntag215_layout_round_trips():
    memory = build_memory(MESSAGE)
    assert len(memory) == DATA_START + NTAG215_DATA_BYTES
    assert memory[CC_PAGE * 4 : CC_PAGE * 4 + 4] == bytes([0xE1, 0x10, 0x3F, 0x00])
    assert extract_ndef(memory) == MESSAGE


def test_messages_longer_than_254_bytes_use_three_byte_tlv_length():
    long_message = encode_message([uri_record("https://example.com/" + "a" * 300)])
    memory = build_memory(long_message)
    assert memory[DATA_START + 1] == 0xFF
    assert extract_ndef(memory) == long_message


def test_skips_null_and_lock_control_tlvs_before_the_ndef_tlv():
    memory = bytearray(build_memory(MESSAGE))
    tlvs = bytes([0x00, 0x01, 0x03, 0xA0, 0x10, 0x44, 0x03, len(MESSAGE)]) + MESSAGE + b"\xfe"
    memory[DATA_START : DATA_START + len(tlvs)] = tlvs
    assert extract_ndef(bytes(memory)) == MESSAGE


def test_rejects_message_that_does_not_fit_the_tag():
    with pytest.raises(NdefFormatError, match="tag offers"):
        build_memory(bytes(600))


@pytest.mark.parametrize(
    ("patch", "error", "match"),
    [
        ({CC_PAGE * 4: 0x00}, UnsupportedFormatError, "not NDEF formatted"),
        ({CC_PAGE * 4 + 1: 0x20}, UnsupportedFormatError, "mapping version"),
        ({CC_PAGE * 4 + 3: 0xF0}, UnsupportedFormatError, "read access"),
        ({DATA_START: 0xFE}, NdefFormatError, "no NDEF message"),
        ({DATA_START + 1: 0x00}, NdefFormatError, "holds no NDEF"),
        ({DATA_START + 1: 0xFF, DATA_START + 2: 0x03, DATA_START + 3: 0x00}, NdefFormatError, "exceeds"),
    ],
    ids=["blank tag", "version 2.0", "read protected", "only terminator", "empty NDEF TLV", "TLV too long"],
)
def test_rejects_unusable_tags(patch, error, match):
    memory = bytearray(build_memory(MESSAGE))
    for offset, value in patch.items():
        memory[offset] = value
    with pytest.raises(error, match=match):
        extract_ndef(bytes(memory))
