import os

import pytest


def pytest_collection_modifyitems(config, items):
    if os.getenv("NFC_READER"):
        return
    skip = pytest.mark.skip(reason="no physical NFC reader configured (set NFC_READER)")
    for item in items:
        if "hardware" in item.keywords:
            item.add_marker(skip)
