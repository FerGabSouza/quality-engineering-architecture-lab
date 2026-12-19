"""Reader abstraction. The application depends on TagReader; tests inject a simulated
reader and the hardware suite injects an nfcpy-backed one."""

from __future__ import annotations

import logging
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Protocol

from .errors import ReaderUnavailableError, TagReadError, TagTimeoutError
from .ndef import parse_message
from .payload import ProductLink, product_link_from
from .type2 import extract_ndef

log = logging.getLogger("lab_nfc.reader")


class TagReader(Protocol):
    def read_memory(self, timeout: float) -> bytes: ...


@dataclass
class SimulatedTag:
    memory: bytes
    # Fault injection: fail the first N reads, or take longer than the timeout.
    transient_failures: int = 0
    response_time: float = 0.0


@dataclass
class SimulatedReader:
    """In-memory reader with deterministic fault injection."""

    tag: SimulatedTag | None = None
    enabled: bool = True
    sleep: Callable[[float], None] = time.sleep
    reads: int = field(default=0, init=False)

    def read_memory(self, timeout: float) -> bytes:
        self.reads += 1
        if not self.enabled:
            raise ReaderUnavailableError("NFC is disabled on this device")
        if self.tag is None:
            raise TagTimeoutError("no tag in the field")
        if self.tag.response_time > timeout:
            self.sleep(timeout)
            raise TagTimeoutError(f"tag did not answer within {timeout:.1f}s")
        if self.tag.transient_failures > 0:
            self.tag.transient_failures -= 1
            raise TagReadError("tag left the field during read")
        return self.tag.memory


class TagService:
    """Reads a product link from a tag with a bounded retry for transient RF errors."""

    def __init__(
        self,
        reader: TagReader,
        attempts: int = 3,
        timeout: float = 1.0,
        backoff: float = 0.05,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self.reader = reader
        self.attempts = attempts
        self.timeout = timeout
        self.backoff = backoff
        self.sleep = sleep

    def read_product_link(self) -> ProductLink:
        memory = self._read_with_retry()
        return product_link_from(parse_message(extract_ndef(memory)))

    def _read_with_retry(self) -> bytes:
        for attempt in range(1, self.attempts + 1):
            try:
                return self.reader.read_memory(self.timeout)
            except ReaderUnavailableError:
                raise  # retrying cannot switch NFC on
            except TagReadError as error:
                log.warning("tag read failed", extra={"attempt": attempt, "error": str(error)})
                if attempt == self.attempts:
                    raise
                self.sleep(self.backoff * attempt)
        raise AssertionError("unreachable")
