class NfcError(Exception):
    """Base class for NFC errors surfaced to callers."""


class NdefFormatError(NfcError):
    """Bytes do not form a valid NDEF message."""


class UnsupportedFormatError(NfcError):
    """Valid NFC data that this application deliberately does not handle."""


class InvalidPayloadError(NfcError):
    """Valid NDEF whose content is not acceptable to the application."""


class TagReadError(NfcError):
    """Communication with the tag failed (tag moved away, CRC error, ...). Usually transient."""


class TagTimeoutError(TagReadError):
    """The tag did not answer within the read budget."""


class ReaderUnavailableError(NfcError):
    """No reader is present or it is disabled (for example NFC switched off on the phone)."""
