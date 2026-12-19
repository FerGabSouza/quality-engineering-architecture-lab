"""Polling helper: asynchronous outcomes are awaited with a deadline, never with fixed sleeps."""

from collections.abc import Callable
from typing import TypeVar

from tenacity import retry, retry_if_exception_type, stop_after_delay, wait_fixed

T = TypeVar("T")


def eventually(assertion: Callable[[], T], timeout: float = 10.0, interval: float = 0.25) -> T:
    @retry(
        stop=stop_after_delay(timeout),
        wait=wait_fixed(interval),
        retry=retry_if_exception_type(AssertionError),
        reraise=True,
    )
    def attempt() -> T:
        return assertion()

    return attempt()
