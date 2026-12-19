import allure
import pytest

from lab_nfc.errors import InvalidPayloadError, UnsupportedFormatError
from lab_nfc.ndef import Record, Tnf, text_record, uri_record
from lab_nfc.payload import product_link_from

pytestmark = allure.feature("Tag payload rules")


@pytest.mark.parametrize(
    ("uri", "product_id"),
    [("labshop://product/7", 7), ("mydemoapprn://product-details/1", 1), ("labshop://product/999999", 999999)],
)
def test_accepts_product_links(uri, product_id):
    assert product_link_from([uri_record(uri)]).product_id == product_id


@pytest.mark.smoke
def test_uses_the_uri_record_when_a_text_label_comes_first():
    assert product_link_from([text_record("Headlamp"), uri_record("labshop://product/3")]).product_id == 3


@pytest.mark.parametrize(
    "uri",
    [
        "https://evil.example/product/7",
        "labshop://product/0",
        "labshop://product/07",
        "labshop://product/1234567",
        "labshop://product/7?redirect=https://evil.example",
        "labshop://product/-1",
        "labshop://product/" + "1" * 300,
    ],
    ids=["foreign host", "zero id", "leading zero", "id too long", "query string", "negative", "oversized"],
)
def test_rejects_uris_that_are_not_product_links(uri):
    with pytest.raises(InvalidPayloadError):
        product_link_from([uri_record(uri)])


@pytest.mark.parametrize(
    "records",
    [[text_record("just text")], [Record(Tnf.MEDIA, b"text/vcard", b"BEGIN:VCARD")], [Record(Tnf.EMPTY)]],
    ids=["text only", "vcard", "empty record"],
)
def test_tags_without_uri_are_unsupported(records):
    with pytest.raises(UnsupportedFormatError, match="no URI record"):
        product_link_from(records)
