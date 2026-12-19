import contextlib

import allure
import ndef as oracle
import pytest
from hypothesis import given
from hypothesis import strategies as st

from lab_nfc.errors import NdefFormatError, UnsupportedFormatError
from lab_nfc.ndef import Record, Tnf, decode_text, decode_uri, encode_message, parse_message, text_record, uri_record

pytestmark = allure.feature("NDEF codec")

# Reference encodings worked out from NFC Forum NDEF 1.0 and the URI/Text RTD specifications.
HTTPS_EXAMPLE = bytes.fromhex("d1010c5504") + b"example.com"
TEXT_HELLO_EN = bytes.fromhex("d101085402656e") + b"Hello"


class TestKnownVectors:
    def test_decodes_uri_record_with_https_prefix(self):
        [record] = parse_message(HTTPS_EXAMPLE)
        assert decode_uri(record) == "https://example.com"

    def test_encodes_uri_record_with_the_longest_matching_prefix(self):
        assert encode_message([uri_record("https://www.example.com")])[4] == 0x02  # "https://www."
        assert encode_message([uri_record("https://example.com")]) == HTTPS_EXAMPLE

    def test_decodes_utf8_text_record(self):
        [record] = parse_message(TEXT_HELLO_EN)
        assert decode_text(record) == ("Hello", "en")

    def test_decodes_utf16_text_record(self):
        payload = bytes([0x80 | 2]) + b"pt" + "Olá".encode("utf-16")
        assert decode_text(Record(Tnf.WELL_KNOWN, b"T", payload)) == ("Olá", "pt")

    def test_unknown_scheme_uses_prefix_zero(self):
        record = uri_record("labshop://product/42")
        assert record.payload[0] == 0x00
        assert decode_uri(record) == "labshop://product/42"


class TestMessageStructure:
    def test_multi_record_message_sets_mb_on_first_and_me_on_last(self):
        data = encode_message([uri_record("https://a.example"), text_record("label")])
        records = parse_message(data)
        assert [r.type for r in records] == [b"U", b"T"]
        assert data[0] & 0x80  # MB on the first record
        assert not data[0] & 0x40  # ME not on the first record

    def test_long_payload_uses_four_byte_length(self):
        record = Record(Tnf.MEDIA, b"application/octet-stream", bytes(300))
        data = encode_message([record])
        assert not data[0] & 0x10  # SR cleared
        assert parse_message(data) == [record]

    def test_record_id_round_trips(self):
        record = Record(Tnf.EXTERNAL, b"lab.example:sku", b"NFC-007", id=b"#1")
        assert parse_message(encode_message([record])) == [record]


class TestInvalidInput:
    @pytest.mark.parametrize(
        ("data", "reason"),
        [
            (b"", "empty"),
            (HTTPS_EXAMPLE[:-3], "truncated"),
            (HTTPS_EXAMPLE + b"\x00", "trailing"),
            (bytes([0x91]) + HTTPS_EXAMPLE[1:], "without a record flagged ME"),
            (bytes([0x51]) + HTTPS_EXAMPLE[1:], "MB flag"),
            (bytes.fromhex("d7000000"), "reserved"),
            (bytes.fromhex("d0010000") + b"U", "empty record"),
            (bytes.fromhex("d1000100") + b"x", "requires a type"),
        ],
        ids=[
            "empty",
            "truncated",
            "trailing bytes",
            "missing ME",
            "missing MB",
            "reserved TNF",
            "empty with type",
            "well-known without type",
        ],
    )
    def test_rejects_malformed_messages(self, data, reason):
        with pytest.raises(NdefFormatError, match=reason):
            parse_message(data)

    def test_rejects_chunked_records_as_unsupported(self):
        with pytest.raises(UnsupportedFormatError, match="chunked"):
            parse_message(bytes.fromhex("b1010355") + b"\x04ab")

    def test_rejects_reserved_uri_identifier_code(self):
        with pytest.raises(NdefFormatError, match="reserved URI identifier"):
            decode_uri(Record(Tnf.WELL_KNOWN, b"U", b"\x24example"))

    def test_rejects_invalid_utf8_in_text(self):
        with pytest.raises(NdefFormatError, match="UTF-8"):
            decode_text(Record(Tnf.WELL_KNOWN, b"T", b"\x02en\xff\xfe"))

    def test_rejects_text_reserved_status_bit(self):
        with pytest.raises(NdefFormatError, match="reserved bit"):
            decode_text(Record(Tnf.WELL_KNOWN, b"T", b"\x42en"))


uris = st.text(alphabet=st.characters(min_codepoint=33, max_codepoint=0x2FFF), min_size=1, max_size=300)


class TestProperties:
    @given(st.lists(st.one_of(uris.map(uri_record), st.text(max_size=200).map(text_record)), min_size=1, max_size=5))
    def test_encode_then_parse_is_identity(self, records):
        assert parse_message(encode_message(records)) == records

    @given(uris)
    def test_uri_encoding_matches_independent_implementation(self, uri):
        ours = encode_message([uri_record(uri)])
        theirs = b"".join(oracle.message_encoder([oracle.UriRecord(uri)]))
        assert decode_uri(parse_message(theirs)[0]) == uri
        assert [r.iri for r in oracle.message_decoder(ours)] == [uri]

    @given(st.binary(max_size=64))
    def test_parser_never_raises_unexpected_exceptions(self, data):
        with contextlib.suppress(NdefFormatError, UnsupportedFormatError):
            parse_message(data)
