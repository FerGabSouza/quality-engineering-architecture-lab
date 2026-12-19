"""Business rules for what the lab shop accepts from a scanned tag."""

from __future__ import annotations

import re
from dataclasses import dataclass

from .errors import InvalidPayloadError, UnsupportedFormatError
from .ndef import Record, Tnf, decode_uri

MAX_URI_LENGTH = 256
# labshop:// is the lab's own scheme; mydemoapprn:// is the deep-link scheme of the
# Sauce Labs demo app used by the Appium suite, so a tag can open a product there.
PRODUCT_LINK = re.compile(r"^(?:labshop://product/|mydemoapprn://product-details/)(?P<id>[1-9]\d{0,5})$")


@dataclass(frozen=True)
class ProductLink:
    product_id: int
    uri: str


def product_link_from(records: list[Record]) -> ProductLink:
    """Uses the first URI record; other records (for example a Text label) are ignored."""
    uri_records = [r for r in records if r.tnf is Tnf.WELL_KNOWN and r.type == b"U"]
    if not uri_records:
        kinds = ", ".join(f"{r.tnf.name}:{r.type.decode(errors='replace')}" for r in records)
        raise UnsupportedFormatError(f"no URI record on tag (found {kinds})")
    uri = decode_uri(uri_records[0])
    if len(uri) > MAX_URI_LENGTH:
        raise InvalidPayloadError(f"URI longer than {MAX_URI_LENGTH} characters")
    match = PRODUCT_LINK.match(uri)
    if not match:
        raise InvalidPayloadError(f"URI is not a product link: {uri!r}")
    return ProductLink(int(match["id"]), uri)
