---
name: nfc
description: Conventions and review checklist for the NFC module (NDEF codec, Type 2 tag layout, payload rules, simulated reader, hardware tests) in nfc/. Use when writing, changing or reviewing NFC code or tests.
---
# NFC

`nfc/lab_nfc` implements what the mobile app needs from an NFC tag: NDEF encoding/decoding, NTAG21x (Type 2) memory layout, product-link payload rules and a reader abstraction.

## Layers (ADR 0011)

- `tests/unit`: pure logic. Known byte vectors, Hypothesis round-trip properties, and `ndeflib` as an independent oracle.
- `tests/integration`: the tag service with the simulated reader (`reader.py`).
- `tests/hardware`: real reader through nfcpy. Marked `hardware`, skipped unless `NFC_READER` is set.

## Rules

1. Byte-level expectations are written as hex literals with a comment pointing to the spec section (NFC Forum NDEF, Type 2 Tag).
2. Every new record type or TLV gets a known-vector test and a round-trip property.
3. Never report a hardware test as passed when it was skipped. Hardware results are recorded with reader, tag model and date in `docs/test-strategy/mobile-and-nfc.md`.
4. Errors are typed (`lab_nfc/errors.py`); tests assert the type and the message fragment.
5. Payload rules (`payload.py`) accept only product links of the shop domain; parametrize accepted and rejected URIs.

## Run

```bash
cd nfc && .venv/bin/pytest -q
NFC_READER=usb:072f:2200 .venv/bin/pytest -m hardware
```

## Review checklist

- [ ] Known vectors and properties for codec changes
- [ ] Hardware boundary respected (no hardware calls outside `tests/hardware`)
- [ ] Typed errors asserted
