"""Minimal NDEF codec following NFC Forum NDEF 1.0 and the URI/Text RTDs.

Chunked records are rejected as unsupported: tags read by the lab app are small and
single-chunk, and accepting chunks would add reassembly logic with no use case.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import IntEnum

from .errors import NdefFormatError, UnsupportedFormatError

MB, ME, CF, SR, IL = 0x80, 0x40, 0x20, 0x10, 0x08


class Tnf(IntEnum):
    EMPTY = 0
    WELL_KNOWN = 1
    MEDIA = 2
    ABSOLUTE_URI = 3
    EXTERNAL = 4
    UNKNOWN = 5
    UNCHANGED = 6
    RESERVED = 7


URI_PREFIXES = (
    "", "http://www.", "https://www.", "http://", "https://", "tel:", "mailto:",
    "ftp://anonymous:anonymous@", "ftp://ftp.", "ftps://", "sftp://", "smb://", "nfs://",
    "ftp://", "dav://", "news:", "telnet://", "imap:", "rtsp://", "urn:", "pop:", "sip:",
    "sips:", "tftp:", "btspp://", "btl2cap://", "btgoep://", "tcpobex://", "irdaobex://",
    "file://", "urn:epc:id:", "urn:epc:tag:", "urn:epc:pat:", "urn:epc:raw:", "urn:epc:", "urn:nfc:",
)  # fmt: skip


@dataclass(frozen=True)
class Record:
    tnf: Tnf
    type: bytes = b""
    payload: bytes = b""
    id: bytes = field(default=b"")


def parse_message(data: bytes) -> list[Record]:
    if not data:
        raise NdefFormatError("empty NDEF message")
    records: list[Record] = []
    offset = 0
    while offset < len(data):
        header = data[offset]
        offset += 1
        tnf = Tnf(header & 0x07)
        if header & CF or tnf is Tnf.UNCHANGED:
            raise UnsupportedFormatError("chunked NDEF records are not supported")
        if tnf is Tnf.RESERVED:
            raise NdefFormatError("TNF 0x07 is reserved")
        if bool(header & MB) != (not records):
            raise NdefFormatError("MB flag must be set on the first record only")

        type_length = _take(data, offset, 1)[0]
        offset += 1
        length_size = 1 if header & SR else 4
        payload_length = int.from_bytes(_take(data, offset, length_size), "big")
        offset += length_size
        id_length = 0
        if header & IL:
            id_length = _take(data, offset, 1)[0]
            offset += 1

        record_type = _take(data, offset, type_length)
        offset += type_length
        record_id = _take(data, offset, id_length)
        offset += id_length
        payload = _take(data, offset, payload_length)
        offset += payload_length

        _validate_tnf(tnf, record_type, record_id, payload)
        records.append(Record(tnf, record_type, payload, record_id))

        if header & ME:
            if offset != len(data):
                raise NdefFormatError(f"{len(data) - offset} trailing bytes after ME record")
            return records
    raise NdefFormatError("message ended without a record flagged ME")


def encode_message(records: list[Record]) -> bytes:
    if not records:
        raise NdefFormatError("an NDEF message needs at least one record")
    out = bytearray()
    for index, record in enumerate(records):
        _validate_tnf(record.tnf, record.type, record.id, record.payload)
        header = int(record.tnf)
        header |= MB if index == 0 else 0
        header |= ME if index == len(records) - 1 else 0
        short = len(record.payload) < 256
        header |= SR if short else 0
        header |= IL if record.id else 0
        out.append(header)
        out.append(len(record.type))
        out += len(record.payload).to_bytes(1 if short else 4, "big")
        if record.id:
            out.append(len(record.id))
        out += record.type + record.id + record.payload
    return bytes(out)


def uri_record(uri: str) -> Record:
    # Longest matching prefix gives the most compact encoding.
    code = max(
        (i for i, prefix in enumerate(URI_PREFIXES) if prefix and uri.startswith(prefix)),
        key=lambda i: len(URI_PREFIXES[i]),
        default=0,
    )
    return Record(Tnf.WELL_KNOWN, b"U", bytes([code]) + uri[len(URI_PREFIXES[code]) :].encode("utf-8"))


def decode_uri(record: Record) -> str:
    _expect_well_known(record, b"U")
    if not record.payload:
        raise NdefFormatError("URI record without payload")
    code = record.payload[0]
    if code >= len(URI_PREFIXES):
        raise NdefFormatError(f"reserved URI identifier code 0x{code:02x}")
    return URI_PREFIXES[code] + _utf8(record.payload[1:])


def text_record(text: str, language: str = "en") -> Record:
    lang = language.encode("ascii")
    if not 0 < len(lang) < 64:
        raise ValueError("language code must have 1 to 63 characters")
    return Record(Tnf.WELL_KNOWN, b"T", bytes([len(lang)]) + lang + text.encode("utf-8"))


def decode_text(record: Record) -> tuple[str, str]:
    """Returns (text, language)."""
    _expect_well_known(record, b"T")
    if not record.payload:
        raise NdefFormatError("Text record without status byte")
    status = record.payload[0]
    if status & 0x40:
        raise NdefFormatError("reserved bit set in Text record status byte")
    lang_length = status & 0x3F
    if lang_length == 0 or 1 + lang_length > len(record.payload):
        raise NdefFormatError("invalid language code length")
    language = record.payload[1 : 1 + lang_length].decode("ascii", errors="strict")
    body = record.payload[1 + lang_length :]
    try:
        text = body.decode("utf-16") if status & 0x80 else body.decode("utf-8")
    except UnicodeDecodeError as error:
        raise NdefFormatError(f"text is not valid {'UTF-16' if status & 0x80 else 'UTF-8'}") from error
    return text, language


def _validate_tnf(tnf: Tnf, record_type: bytes, record_id: bytes, payload: bytes) -> None:
    if tnf is Tnf.EMPTY and (record_type or record_id or payload):
        raise NdefFormatError("empty record must not have type, id or payload")
    if tnf in (Tnf.UNKNOWN, Tnf.UNCHANGED) and record_type:
        raise NdefFormatError(f"TNF {tnf.name} must not have a type")
    if tnf in (Tnf.WELL_KNOWN, Tnf.MEDIA, Tnf.ABSOLUTE_URI, Tnf.EXTERNAL) and not record_type:
        raise NdefFormatError(f"TNF {tnf.name} requires a type")


def _expect_well_known(record: Record, record_type: bytes) -> None:
    if record.tnf is not Tnf.WELL_KNOWN or record.type != record_type:
        raise UnsupportedFormatError(
            f"expected well-known {record_type!r} record, got {record.tnf.name} {record.type!r}"
        )


def _take(data: bytes, offset: int, size: int) -> bytes:
    if offset + size > len(data):
        raise NdefFormatError(f"truncated message: needed {size} bytes at offset {offset}")
    return data[offset : offset + size]


def _utf8(raw: bytes) -> str:
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError as error:
        raise NdefFormatError("URI is not valid UTF-8") from error
