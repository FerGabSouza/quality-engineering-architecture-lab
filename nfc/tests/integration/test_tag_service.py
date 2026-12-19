"""TagService against the simulated reader: the full path from tag memory to product link,
including transient RF failures, timeouts and a disabled reader."""

import allure
import pytest

from lab_nfc.errors import (
    InvalidPayloadError,
    ReaderUnavailableError,
    TagReadError,
    TagTimeoutError,
    UnsupportedFormatError,
)
from lab_nfc.ndef import encode_message, text_record, uri_record
from lab_nfc.reader import SimulatedReader, SimulatedTag, TagService
from lab_nfc.type2 import build_memory

pytestmark = allure.feature("Tag reading (simulated)")


def tag_with(*records, **faults) -> SimulatedTag:
    return SimulatedTag(build_memory(encode_message(list(records))), **faults)


def service(reader, **kwargs) -> TagService:
    return TagService(reader, sleep=lambda _: None, **kwargs)


def test_reads_product_link_from_a_valid_tag():
    reader = SimulatedReader(tag_with(text_record("Headlamp"), uri_record("labshop://product/3")))
    link = service(reader).read_product_link()
    assert (link.product_id, reader.reads) == (3, 1)


def test_recovers_from_transient_read_errors_within_the_retry_budget():
    reader = SimulatedReader(tag_with(uri_record("labshop://product/3"), transient_failures=2))
    assert service(reader, attempts=3).read_product_link().product_id == 3
    assert reader.reads == 3


def test_gives_up_after_the_retry_budget():
    reader = SimulatedReader(tag_with(uri_record("labshop://product/3"), transient_failures=5))
    with pytest.raises(TagReadError):
        service(reader, attempts=3).read_product_link()
    assert reader.reads == 3


def test_slow_tag_times_out_without_waiting_for_it():
    waited: list[float] = []
    reader = SimulatedReader(tag_with(uri_record("labshop://product/3"), response_time=5.0), sleep=waited.append)
    with pytest.raises(TagTimeoutError):
        service(reader, attempts=1, timeout=0.5).read_product_link()
    assert waited == [0.5]


def test_no_tag_in_field_is_reported_as_timeout():
    with pytest.raises(TagTimeoutError, match="no tag"):
        service(SimulatedReader(tag=None), attempts=2).read_product_link()


def test_disabled_reader_fails_fast_without_retrying():
    reader = SimulatedReader(tag_with(uri_record("labshop://product/3")), enabled=False)
    with pytest.raises(ReaderUnavailableError):
        service(reader, attempts=3).read_product_link()
    assert reader.reads == 1


def test_blank_tag_is_reported_as_unsupported():
    reader = SimulatedReader(SimulatedTag(bytes(64)))
    with pytest.raises(UnsupportedFormatError, match="not NDEF formatted"):
        service(reader).read_product_link()


def test_valid_ndef_with_foreign_link_is_rejected():
    reader = SimulatedReader(tag_with(uri_record("https://phishing.example/product/3")))
    with pytest.raises(InvalidPayloadError):
        service(reader).read_product_link()
