"""Reads the raw outputs of every framework into one normalised model.

Only files produced by real runs are read. A suite with no results is reported as
"not executed" rather than as zero tests passed.
"""

from __future__ import annotations

import csv
import json
import xml.etree.ElementTree as ET
from dataclasses import asdict, dataclass, field
from pathlib import Path

# Folder name under reports/raw -> (framework label, layer)
SUITES: dict[str, tuple[str, str]] = {
    "shop-api-unit": ("Vitest - shop-api unit/component", "Unit & component"),
    "storefront-component": ("Vitest + MSW - storefront", "Unit & component"),
    "rest-assured": ("REST Assured + Cucumber", "API"),
    "karate": ("Karate", "API"),
    "playwright-api": ("Playwright API", "API"),
    "contracts": ("OpenAPI + Pact", "Contract"),
    "playwright": ("Playwright E2E", "Web"),
    "playwright-chromium": ("Playwright - Chromium", "Web"),
    "playwright-firefox": ("Playwright - Firefox", "Web"),
    "playwright-webkit": ("Playwright - WebKit", "Web"),
    "playwright-accessibility": ("Playwright + axe-core", "Accessibility"),
    "playwright-visual": ("Playwright visual", "Visual regression"),
    "selenium-chrome": ("Selenium Grid - Chrome", "Web"),
    "selenium-firefox": ("Selenium Grid - Firefox", "Web"),
    "robot": ("Robot Framework", "Web"),
    "integration": ("pytest - integration/DB/messaging", "Integration"),
    "nfc": ("pytest - NFC (simulated)", "NFC"),
    "mobile": ("pytest - Appium", "Mobile"),
}


@dataclass
class Failure:
    test: str
    message: str


@dataclass
class SuiteResult:
    key: str
    framework: str
    layer: str
    tests: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    duration_s: float = 0.0
    failures: list[Failure] = field(default_factory=list)
    report_links: list[tuple[str, str]] = field(default_factory=list)

    @property
    def pass_rate(self) -> float | None:
        executed = self.passed + self.failed
        return None if executed == 0 else self.passed / executed


@dataclass
class PerfRun:
    tool: str
    scenario: str
    requests: int
    throughput_rps: float
    error_rate: float
    p50_ms: float
    p95_ms: float
    p99_ms: float
    gate: str  # "passed" | "failed" | "n/a"
    report: str | None = None


def _junit_files(folder: Path) -> list[Path]:
    files = []
    for path in folder.rglob("*.xml"):
        if any(part in {"node_modules", "html"} for part in path.parts):
            continue
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError:
            continue
        if root.tag in {"testsuite", "testsuites"}:
            files.append(path)
    return files


def _read_junit(result: SuiteResult, path: Path) -> None:
    root = ET.parse(path).getroot()
    suites = [root] if root.tag == "testsuite" else root.findall("testsuite")
    for suite in suites:
        for case in suite.iter("testcase"):
            result.tests += 1
            result.duration_s += float(case.get("time") or 0)
            problem = case.find("failure")
            if problem is None:
                problem = case.find("error")
            if problem is not None:
                result.failed += 1
                name = f"{case.get('classname', '')} > {case.get('name', '')}".strip(" >")
                message = (problem.get("message") or problem.text or "").strip().splitlines()
                result.failures.append(Failure(name, message[0][:300] if message else ""))
            elif case.find("skipped") is not None:
                result.skipped += 1
            else:
                result.passed += 1


def collect_suites(raw: Path) -> list[SuiteResult]:
    results = []
    for key, (framework, layer) in SUITES.items():
        folder = raw / key
        if not folder.is_dir():
            continue  # suite not executed in this run: leave it out rather than show zeros
        result = SuiteResult(key, framework, layer)
        files = _junit_files(folder)
        # Karate writes one XML per feature plus none aggregated; surefire writes TEST-*.xml.
        if key == "karate":
            files = [f for f in files if "karate-reports" in f.parts]
        elif key in {"rest-assured"} or key.startswith("selenium"):
            files = [f for f in files if f.name.startswith("TEST-")]
        for path in files:
            _read_junit(result, path)
        results.append(result)
    return results


def _k6(raw: Path) -> list[PerfRun]:
    runs = []
    for path in sorted((raw / "k6").glob("k6-*-summary.json")):
        profile = path.stem.removeprefix("k6-").removesuffix("-summary")
        metrics = json.loads(path.read_text())["metrics"]
        duration = metrics["http_req_duration"]
        thresholds_ok = all(
            not failed for metric in metrics.values() for failed in (metric.get("thresholds") or {}).values()
        )
        report = path.with_name(f"k6-{profile}-report.html")
        runs.append(
            PerfRun(
                tool="k6",
                scenario=profile,
                requests=int(metrics["http_reqs"]["count"]),
                throughput_rps=metrics["http_reqs"]["rate"],
                error_rate=metrics["http_req_failed"]["value"],
                p50_ms=duration["med"],
                p95_ms=duration["p(95)"],
                p99_ms=duration.get("p(99)", 0.0),
                gate="passed" if thresholds_ok else "failed",
                report=str(report.relative_to(raw)) if report.exists() else None,
            )
        )
    return runs


def _jmeter(raw: Path) -> list[PerfRun]:
    stats_path = raw / "jmeter" / "html" / "statistics.json"
    if not stats_path.exists():
        return []
    total = json.loads(stats_path.read_text())["Total"]
    gate_file = raw / "jmeter" / "gate.txt"
    gate = "n/a"
    if gate_file.exists():
        gate = "passed" if "PASSED" in gate_file.read_text() else "failed"
    return [
        PerfRun(
            tool="JMeter",
            scenario="checkout load",
            requests=total["sampleCount"],
            throughput_rps=total["throughput"],
            error_rate=total["errorPct"] / 100,
            p50_ms=total["medianResTime"],
            p95_ms=total["pct2ResTime"],
            p99_ms=total["pct3ResTime"],
            gate=gate,
            report="jmeter/html/index.html",
        )
    ]


def _locust(raw: Path) -> list[PerfRun]:
    stats_path = raw / "locust" / "locust_stats.csv"
    if not stats_path.exists():
        return []
    with stats_path.open(newline="") as handle:
        rows = {row["Name"]: row for row in csv.DictReader(handle)}
    total = rows["Aggregated"]
    requests = int(total["Request Count"])
    gate_file = raw / "locust" / "gate.txt"
    gate = "n/a"
    if gate_file.exists():
        gate = "passed" if "PASSED" in gate_file.read_text() else "failed"
    return [
        PerfRun(
            tool="Locust",
            scenario="step load",
            requests=requests,
            throughput_rps=float(total["Requests/s"]),
            error_rate=int(total["Failure Count"]) / requests if requests else 0.0,
            p50_ms=float(total["50%"]),
            p95_ms=float(total["95%"]),
            p99_ms=float(total["99%"]),
            gate=gate,
            report="locust/locust-report.html",
        )
    ]


def collect_performance(raw: Path) -> list[PerfRun]:
    return _k6(raw) + _jmeter(raw) + _locust(raw)


def collect_pacts(raw: Path) -> list[dict]:
    pacts = []
    for path in sorted((raw / "contracts").rglob("*.json")):
        try:
            document = json.loads(path.read_text())
        except (json.JSONDecodeError, UnicodeDecodeError):
            continue
        if "interactions" not in document:
            continue
        pacts.append(
            {
                "consumer": document["consumer"]["name"],
                "provider": document["provider"]["name"],
                "interactions": [i["description"] for i in document["interactions"]],
                "spec": document.get("metadata", {}).get("pactSpecification", {}).get("version", "?"),
            }
        )
    return pacts


def collect_evidence(raw: Path) -> list[Path]:
    """Failure screenshots from browser suites (Playwright artifacts, Robot, Selenium attachments)."""
    patterns = ("test-failed-*.png", "selenium-screenshot-*.png")
    return sorted({path for pattern in patterns for path in raw.rglob(pattern)})


def to_jsonable(obj):
    return asdict(obj)
