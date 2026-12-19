# 0011 — NFC: own codec with an independent oracle; hardware tests separated

## Context

NFC behaviour needs a reader, a tag and usually a phone. CI has none of them. Claims of hardware testing without hardware are not acceptable.

## Decision

- `nfc/lab_nfc` implements the parts the app needs: NDEF record parsing/encoding (short/long records, IDs, MB/ME rules, URI and Text RTDs), the NFC Forum Type 2 memory layout (capability container, TLVs, 3-byte lengths) and business rules for product links.
- Correctness is checked against hand-derived spec vectors and against **ndeflib** as an independent oracle in Hypothesis property tests (round-trip and cross-implementation).
- A `SimulatedReader` injects RF errors, slow tags, missing tags and a disabled reader; `TagService` has a bounded retry that never retries a disabled reader.
- Hardware tests (`nfc/tests/hardware`, marker `hardware`) use nfcpy with a USB reader and run only when `NFC_READER` is set.
- Mobile integration: the URI read from a tag is handed to the app as a deep link (`mobile: deepLink`), the same path Android takes after dispatching `NDEF_DISCOVERED`. The physical tap itself is out of automated scope.
- Chunked records are rejected as unsupported on purpose.

## Consequences

- 55 simulated tests run everywhere; hardware tests are reported as skipped, never as passed.
