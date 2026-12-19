"""NFC Forum Type 2 tag memory layout (NTAG21x family): capability container and TLV blocks."""

from __future__ import annotations

from .errors import NdefFormatError, UnsupportedFormatError

PAGE_SIZE = 4
CC_PAGE = 3
DATA_START = 4 * PAGE_SIZE
CC_MAGIC = 0xE1
NULL_TLV, LOCK_TLV, MEMORY_TLV, NDEF_TLV, PROPRIETARY_TLV, TERMINATOR_TLV = 0x00, 0x01, 0x02, 0x03, 0xFD, 0xFE

NTAG215_DATA_BYTES = 504


def build_memory(ndef_message: bytes, data_area_size: int = NTAG215_DATA_BYTES, uid: bytes = bytes(7)) -> bytes:
    """Lays out a formatted tag: UID/lock pages, capability container, NDEF TLV, terminator."""
    tlv = _ndef_tlv(ndef_message) + bytes([TERMINATOR_TLV])
    if len(tlv) > data_area_size:
        raise NdefFormatError(f"message needs {len(tlv)} bytes, tag offers {data_area_size}")
    header = uid[:3] + bytes([0x88 ^ uid[0] ^ uid[1] ^ uid[2]]) + uid[3:7] + bytes([uid[3] ^ uid[4] ^ uid[5] ^ uid[6]])
    header += bytes([0x48, 0x00, 0x00])  # internal byte + static lock bytes
    cc = bytes([CC_MAGIC, 0x10, data_area_size // 8, 0x00])
    return header + cc + tlv + bytes(data_area_size - len(tlv))


def extract_ndef(memory: bytes) -> bytes:
    """Returns the NDEF message bytes, validating the capability container and walking the TLVs."""
    if len(memory) < DATA_START:
        raise NdefFormatError("memory dump shorter than the capability container")
    cc = memory[CC_PAGE * PAGE_SIZE : CC_PAGE * PAGE_SIZE + 4]
    if cc[0] != CC_MAGIC:
        raise UnsupportedFormatError("tag is not NDEF formatted (capability container magic is not 0xE1)")
    if cc[1] >> 4 != 1:
        raise UnsupportedFormatError(f"unsupported Type 2 mapping version {cc[1] >> 4}.{cc[1] & 0x0F}")
    if cc[3] & 0xF0:
        raise UnsupportedFormatError("tag does not grant read access")

    end = min(len(memory), DATA_START + cc[2] * 8)
    offset = DATA_START
    while offset < end:
        tag = memory[offset]
        offset += 1
        if tag == NULL_TLV:
            continue
        if tag == TERMINATOR_TLV:
            break
        length, offset = _read_length(memory, offset)
        if offset + length > end:
            raise NdefFormatError("TLV exceeds the tag data area")
        if tag == NDEF_TLV:
            if length == 0:
                raise NdefFormatError("tag is formatted but holds no NDEF message")
            return memory[offset : offset + length]
        offset += length  # lock, memory control and proprietary TLVs are skipped
    raise NdefFormatError("no NDEF message TLV found")


def _ndef_tlv(message: bytes) -> bytes:
    if len(message) < 0xFF:
        return bytes([NDEF_TLV, len(message)]) + message
    return bytes([NDEF_TLV, 0xFF]) + len(message).to_bytes(2, "big") + message


def _read_length(memory: bytes, offset: int) -> tuple[int, int]:
    if offset >= len(memory):
        raise NdefFormatError("TLV length missing")
    if memory[offset] != 0xFF:
        return memory[offset], offset + 1
    if offset + 3 > len(memory):
        raise NdefFormatError("three-byte TLV length truncated")
    return int.from_bytes(memory[offset + 1 : offset + 3], "big"), offset + 3
