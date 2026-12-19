"""Prints a Markdown summary of the JUnit files of one suite, for $GITHUB_STEP_SUMMARY.

python reports/dashboard/job_summary.py <name> <folder>
"""

from __future__ import annotations

import sys
from pathlib import Path

from collect import SuiteResult, _junit_files, _read_junit


def main(name: str, folder: Path) -> int:
    result = SuiteResult(name, name, "")
    files = _junit_files(folder) if folder.is_dir() else []
    # Surefire writes TEST-*.xml next to per-feature copies; read only those to avoid double counting.
    if any(f.name.startswith("TEST-") for f in files):
        files = [f for f in files if f.name.startswith("TEST-")]
    for path in files:
        _read_junit(result, path)
    print(f"### {name}\n")
    if not files:
        print("No JUnit results were produced. Check the job log.")
        return 0
    print("| Tests | Passed | Failed | Skipped | Time |")
    print("|---:|---:|---:|---:|---:|")
    print(f"| {result.tests} | {result.passed} | {result.failed} | {result.skipped} | {result.duration_s:.1f}s |")
    if result.failures:
        print("\n**Failures**\n")
        for failure in result.failures[:20]:
            print(f"- `{failure.test}`: {failure.message}")
    print("\nHTML reports are in the `report-" + name + "` artifact of this run.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], Path(sys.argv[2])))
