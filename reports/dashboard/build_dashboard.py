"""Builds the static quality dashboard (GitHub Pages) from real run outputs.

    python reports/dashboard/build_dashboard.py --raw reports/raw --out reports/site \
        --history reports/history.json [--allure]
"""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import shutil
import subprocess
from pathlib import Path

from collect import SUITES, collect_evidence, collect_pacts, collect_performance, collect_suites

HISTORY_LIMIT = 60

# Native reports copied next to the dashboard: (source relative to raw, label)
NATIVE_REPORTS = [
    ("playwright/html", "Playwright HTML report"),
    ("playwright-chromium/html", "Playwright Chromium"),
    ("playwright-firefox/html", "Playwright Firefox"),
    ("playwright-webkit/html", "Playwright WebKit"),
    ("playwright-accessibility/html", "Playwright accessibility"),
    ("playwright-visual/html", "Playwright visual"),
    ("karate/karate-reports", "Karate report"),
    ("robot", "Robot Framework report"),
    ("jmeter/html", "JMeter dashboard"),
    ("k6", "k6 dashboards"),
    ("locust", "Locust report"),
]
ENTRY_FILES = {
    "karate/karate-reports": "karate-summary.html",
    "robot": "report.html",
    "locust": "locust-report.html",
}


def esc(value) -> str:
    return html.escape(str(value), quote=True)


def pct(value: float | None) -> str:
    return "–" if value is None else f"{value * 100:.1f}%"


def copy_native_reports(raw: Path, out: Path) -> list[tuple[str, str]]:
    links = []
    for source, label in NATIVE_REPORTS:
        src = raw / source
        if not src.exists():
            continue
        dest = out / "reports" / source
        shutil.copytree(
            src, dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.jtl", "*.zip", "*.webm", "*.log")
        )
        if source == "k6":
            for page in sorted(dest.glob("k6-*-report.html")):
                links.append((f"reports/k6/{page.name}", f"k6 {page.stem.removeprefix('k6-').removesuffix('-report')}"))
            continue
        entry = ENTRY_FILES.get(source, "index.html")
        if (dest / entry).exists():
            links.append((f"reports/{source}/{entry}", label))
    return links


def generate_allure(raw: Path, out: Path) -> bool:
    results = [str(p) for p in raw.rglob("allure-results") if p.is_dir() and any(p.iterdir())]
    if not results:
        return False
    command = ["npx", "--yes", "allure-commandline@2.34.1", "generate", *results, "-o", str(out / "allure"), "--clean"]
    return subprocess.run(command, check=False, capture_output=True).returncode == 0


# ---------- charts (inline SVG; colours come from CSS custom properties) ----------


def stacked_bar(passed: int, failed: int, skipped: int, width: int = 220) -> str:
    total = passed + failed + skipped
    if total == 0:
        return '<span class="muted">not executed</span>'
    segments, x, gap = [], 0.0, 2
    for count, css, label in (
        (passed, "good", "passed"),
        (failed, "critical", "failed"),
        (skipped, "neutral", "skipped"),
    ):
        if count == 0:
            continue
        w = max(width * count / total - gap, 2)
        segments.append(
            f'<rect class="seg {css}" x="{x:.1f}" y="0" width="{w:.1f}" height="10" rx="2" '
            f'data-tip="{count} {label} ({count / total * 100:.1f}%)"></rect>'
        )
        x += w + gap
    return f'<svg class="bar" width="{width}" height="10" role="img" aria-label="{passed} passed, {failed} failed, {skipped} skipped">{"".join(segments)}</svg>'


def line_chart(points: list[tuple[str, float]], label: str, unit: str, y_max: float | None = None) -> str:
    if len(points) < 2:
        value = (
            (f"{points[0][1]:g}{unit}" if points[0][1] == int(points[0][1]) else f"{points[0][1]:.1f}{unit}")
            if points
            else "–"
        )
        return f'<p class="muted">{esc(label)}: {value}. A trend appears after two or more recorded runs.</p>'
    w, h, pad_l, pad_b, pad_t = 560, 180, 44, 24, 10
    top = y_max if y_max is not None else max(v for _, v in points) * 1.15 or 1
    step = (w - pad_l - 10) / (len(points) - 1)
    coords = [(pad_l + i * step, pad_t + (h - pad_t - pad_b) * (1 - v / top)) for i, (_, v) in enumerate(points)]
    path = " ".join(f"{'M' if i == 0 else 'L'}{x:.1f},{y:.1f}" for i, (x, y) in enumerate(coords))
    grid = "".join(
        f'<line class="grid" x1="{pad_l}" x2="{w - 10}" y1="{pad_t + (h - pad_t - pad_b) * f:.1f}" y2="{pad_t + (h - pad_t - pad_b) * f:.1f}"/>'
        f'<text class="axis" x="{pad_l - 6}" y="{pad_t + (h - pad_t - pad_b) * f + 4:.1f}" text-anchor="end">{top * (1 - f):.0f}{unit}</text>'
        for f in (0, 0.5, 1)
    )
    dots = "".join(
        f'<circle class="dot" cx="{x:.1f}" cy="{y:.1f}" r="4" data-tip="{esc(when)}: {v:.1f}{unit}"/>'
        f'<circle class="hit" cx="{x:.1f}" cy="{y:.1f}" r="12" data-tip="{esc(when)}: {v:.1f}{unit}"/>'
        for (x, y), (when, v) in zip(coords, points, strict=True)
    )
    first, last = points[0][0], points[-1][0]
    return (
        f'<svg class="line-chart" viewBox="0 0 {w} {h}" role="img" aria-label="{esc(label)} per run">{grid}'
        f'<path class="series" d="{path}"/>{dots}'
        f'<text class="axis" x="{pad_l}" y="{h - 6}">{esc(first)}</text>'
        f'<text class="axis" x="{w - 10}" y="{h - 6}" text-anchor="end">{esc(last)}</text></svg>'
    )


def p95_bars(runs) -> str:
    if not runs:
        return ""
    top = max(r.p95_ms for r in runs) * 1.1 or 1
    rows = []
    for r in runs:
        w = max(300 * r.p95_ms / top, 2)
        rows.append(
            f'<div class="hbar"><span class="hbar-label">{esc(r.tool)} · {esc(r.scenario)}</span>'
            f'<svg width="300" height="12"><rect class="series-fill" width="{w:.1f}" height="12" rx="3" '
            f'data-tip="{esc(r.tool)} {esc(r.scenario)}: p95 {r.p95_ms:.1f} ms"/></svg>'
            f'<span class="hbar-value">{r.p95_ms:.0f} ms</span></div>'
        )
    return "".join(rows)


CSS = """
.viz-root{color-scheme:light;--surface-0:#f5f6f8;--surface-1:#ffffff;--border:#dcdfe4;--text-primary:#191919;
--text-secondary:#666666;--series-1:#257de0;--good:#0aac23;--critical:#dc3c3d;--warning:#fbb315;--neutral:#a3a3a3;--grid:#e6e6e6}
@media (prefers-color-scheme:dark){.viz-root{color-scheme:dark;--surface-0:#111111;--surface-1:#191919;--border:#333;
--text-primary:#efefef;--text-secondary:#9c9c9c;--series-1:#338ced;--grid:#2c2c2c;--neutral:#6b6b6b}}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
.viz-root{background:var(--surface-0);color:var(--text-primary);min-height:100vh;padding:24px}
main{max-width:1180px;margin:0 auto}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:0 0 12px}
.muted,.meta{color:var(--text-secondary)}.meta a{color:inherit}
.card{background:var(--surface-1);border:1px solid var(--border);border-radius:8px;padding:16px;margin:16px 0}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:16px}
.tile{background:var(--surface-1);border:1px solid var(--border);border-radius:8px;padding:12px 14px}
.tile .label{color:var(--text-secondary);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.tile .value{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums}
.status{display:inline-flex;align-items:center;gap:6px;font-weight:600}
.status::before{content:"";width:10px;height:10px;border-radius:50%;background:currentColor}
.status.good::before{background:var(--good)}.status.critical::before{background:var(--critical)}.status.neutral::before{background:var(--neutral)}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--border);vertical-align:middle}
th{color:var(--text-secondary);font-weight:500;font-size:12px}td.num,th.num{text-align:right}
.seg.good{fill:var(--good)}.seg.critical{fill:var(--critical)}.seg.neutral{fill:var(--neutral)}
.legend{display:flex;gap:16px;color:var(--text-secondary);font-size:12px;margin-bottom:8px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.grid{stroke:var(--grid);stroke-width:1}.axis{fill:var(--text-secondary);font-size:11px}
.series{fill:none;stroke:var(--series-1);stroke-width:2}.dot{fill:var(--series-1);stroke:var(--surface-1);stroke-width:2}
.hit{fill:transparent}.series-fill{fill:var(--series-1)}.line-chart{width:100%;max-width:560px;height:auto}
.charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}
.hbar{display:grid;grid-template-columns:170px 300px auto;gap:10px;align-items:center;margin:6px 0}
.hbar-label{color:var(--text-secondary)}.links{display:flex;flex-wrap:wrap;gap:8px}
.links a{border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);text-decoration:none}
.links a:hover{border-color:var(--series-1)}.evidence{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.evidence img{width:100%;border:1px solid var(--border);border-radius:6px}code{font-size:12px}
#tip{position:fixed;pointer-events:none;background:var(--text-primary);color:var(--surface-1);padding:4px 8px;border-radius:4px;font-size:12px;display:none;z-index:9}
"""

JS = """
const tip=document.getElementById('tip');
document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(!t){tip.style.display='none';return}
tip.textContent=t.dataset.tip;tip.style.display='block'});
document.addEventListener('mousemove',e=>{tip.style.left=(e.clientX+12)+'px';tip.style.top=(e.clientY+12)+'px'});
"""


def render(suites, perf, pacts, evidence, links, history, meta) -> str:
    executed = [s for s in suites if s.tests]
    totals = {k: sum(getattr(s, k) for s in executed) for k in ("tests", "passed", "failed", "skipped")}
    duration = sum(s.duration_s for s in executed)
    rate = totals["passed"] / (totals["passed"] + totals["failed"]) if totals["passed"] + totals["failed"] else None
    state = "good" if totals["failed"] == 0 and executed else "critical"

    tiles = "".join(
        f'<div class="tile"><div class="label">{label}</div><div class="value">{value}</div></div>'
        for label, value in (
            ("Total tests", totals["tests"]),
            ("Passed", totals["passed"]),
            ("Failed", totals["failed"]),
            ("Skipped", totals["skipped"]),
            ("Success rate", pct(rate)),
            ("Test time", f"{duration / 60:.1f} min"),
        )
    )

    ran = {s.key for s in suites}
    not_run = [framework for key, (framework, _) in SUITES.items() if key not in ran]
    not_run_html = f'<p class="muted">Not run in this build: {esc(", ".join(not_run))}.</p>' if not_run else ""

    suite_rows = "".join(
        f"<tr><td>{esc(s.framework)}</td><td>{esc(s.layer)}</td>"
        f'<td class="num">{s.tests or "–"}</td><td class="num">{s.passed}</td><td class="num">{s.failed}</td>'
        f'<td class="num">{s.skipped}</td><td class="num">{pct(s.pass_rate)}</td><td class="num">{s.duration_s:.1f}s</td>'
        f"<td>{stacked_bar(s.passed, s.failed, s.skipped)}</td></tr>"
        for s in suites
    )

    failures = [(s.framework, f) for s in suites for f in s.failures]
    failure_html = (
        "<table><tr><th>Suite</th><th>Test</th><th>Message</th></tr>"
        + "".join(
            f"<tr><td>{esc(fw)}</td><td>{esc(f.test)}</td><td><code>{esc(f.message)}</code></td></tr>"
            for fw, f in failures
        )
        + "</table>"
        if failures
        else '<p class="muted">No failing tests in this run.</p>'
    )

    perf_rows = "".join(
        f"<tr><td>{esc(r.tool)}</td><td>{esc(r.scenario)}</td><td class='num'>{r.requests:,}</td>"
        f"<td class='num'>{r.throughput_rps:.1f}</td><td class='num'>{r.error_rate * 100:.2f}%</td>"
        f"<td class='num'>{r.p50_ms:.1f}</td><td class='num'>{r.p95_ms:.1f}</td><td class='num'>{r.p99_ms:.1f}</td>"
        f"<td><span class='status {'good' if r.gate == 'passed' else 'critical' if r.gate == 'failed' else 'neutral'}'>{esc(r.gate)}</span></td>"
        + (f"<td><a href='reports/{esc(r.report)}'>report</a></td>" if r.report else "<td></td>")
        + "</tr>"
        for r in perf
    )
    perf_html = (
        "<table><tr><th>Tool</th><th>Scenario</th><th class='num'>Requests</th><th class='num'>Req/s</th>"
        "<th class='num'>Errors</th><th class='num'>p50 ms</th><th class='num'>p95 ms</th><th class='num'>p99 ms</th>"
        f"<th>Quality gate</th><th></th></tr>{perf_rows}</table><h2 style='margin-top:16px'>p95 latency by run</h2>{p95_bars(perf)}"
        if perf
        else '<p class="muted">No performance results in this run.</p>'
    )

    pact_html = (
        "".join(
            f"<p><strong>{esc(p['consumer'])} → {esc(p['provider'])}</strong> "
            f"<span class='muted'>(Pact spec {esc(p['spec'])}, {len(p['interactions'])} interactions)</span></p>"
            "<ul>" + "".join(f"<li>{esc(i)}</li>" for i in p["interactions"]) + "</ul>"
            for p in pacts
        )
        or '<p class="muted">No pact files in this run.</p>'
    )
    contract_suite = next((s for s in suites if s.key == "contracts"), None)
    if contract_suite and contract_suite.tests:
        pact_html += (
            f"<p>Contract suite (OpenAPI validation, JSON Schema drift, consumer and provider verification): "
            f"{contract_suite.passed}/{contract_suite.tests} passed.</p>"
        )

    evidence_html = (
        '<div class="evidence">'
        + "".join(
            f'<figure><a href="{esc(p)}"><img src="{esc(p)}" alt="Failure screenshot {esc(Path(p).name)}" loading="lazy"></a><figcaption class="muted">{esc(Path(p).parent.name)}</figcaption></figure>'
            for p in evidence
        )
        + "</div>"
        if evidence
        else '<p class="muted">No failure screenshots: no browser test failed in this run.</p>'
    )

    links_html = '<div class="links">' + "".join(f'<a href="{esc(h)}">{esc(t)}</a>' for h, t in links) + "</div>"

    trend_rate = [
        (h["date"][:10] + " " + h["commit"][:7], h["pass_rate"] * 100)
        for h in history
        if h.get("pass_rate") is not None
    ]
    trend_tests = [(h["date"][:10] + " " + h["commit"][:7], float(h["tests"])) for h in history]
    trend_p95 = [(h["date"][:10] + " " + h["commit"][:7], h["k6_smoke_p95"]) for h in history if h.get("k6_smoke_p95")]

    run_link = f' · <a href="{esc(meta["run_url"])}">CI run</a>' if meta.get("run_url") else ""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quality dashboard · quality-engineering-architecture-lab</title><style>{CSS}</style></head>
<body><div class="viz-root"><main>
<h1>Quality dashboard</h1>
<p class="meta">Generated {esc(meta["generated"])} · commit <code>{esc(meta["commit"][:12])}</code>{run_link} ·
<span class="status {state}">{"All executed suites passed" if state == "good" else "Failures present" if executed else "No results"}</span></p>
<p class="meta">Every number below is read from files produced by the test runs. Suites that did not run in this build are listed under the table, never counted as passed.</p>
<div class="tiles">{tiles}</div>

<section class="card"><h2>Results by framework</h2>
<div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--critical)"></i>Failed</span><span><i style="background:var(--neutral)"></i>Skipped</span></div>
<table><tr><th>Framework</th><th>Layer</th><th class="num">Tests</th><th class="num">Passed</th><th class="num">Failed</th><th class="num">Skipped</th><th class="num">Success</th><th class="num">Time</th><th>Distribution</th></tr>
{suite_rows}</table>{not_run_html}</section>

<section class="card"><h2>Failures</h2>{failure_html}</section>

<section class="card"><h2>Performance</h2>{perf_html}</section>

<section class="card"><h2>Contracts</h2>{pact_html}</section>

<section class="card"><h2>History</h2><div class="charts">
<div><p class="muted">Success rate (%)</p>{line_chart(trend_rate, "Success rate", "%", 100)}</div>
<div><p class="muted">Executed tests</p>{line_chart(trend_tests, "Executed tests", "")}</div>
<div><p class="muted">k6 smoke p95 (ms)</p>{line_chart(trend_p95, "k6 smoke p95", " ms")}</div>
</div></section>

<section class="card"><h2>Evidence</h2>{evidence_html}</section>

<section class="card"><h2>Detailed reports</h2>{links_html}</section>
</main></div><div id="tip" role="tooltip"></div><script>{JS}</script></body></html>"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, default=Path("reports/raw"))
    parser.add_argument("--out", type=Path, default=Path("reports/site"))
    parser.add_argument("--history", type=Path, default=Path("reports/history.json"))
    parser.add_argument("--commit", default="local")
    parser.add_argument("--run-url", default="")
    parser.add_argument("--allure", action="store_true", help="also generate a merged Allure report (needs Java + npx)")
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    suites = collect_suites(args.raw)
    perf = collect_performance(args.raw)
    pacts = collect_pacts(args.raw)
    links = copy_native_reports(args.raw, args.out)
    if args.allure and generate_allure(args.raw, args.out):
        links.insert(0, ("allure/index.html", "Allure report (all suites)"))

    evidence = []
    for path in collect_evidence(args.raw)[:24]:
        target = args.out / "evidence" / f"{len(evidence):02d}-{path.parent.name[:60]}.png"
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
        evidence.append(str(target.relative_to(args.out)))

    history = json.loads(args.history.read_text()) if args.history.exists() else []
    executed = [s for s in suites if s.tests]
    passed, failed = sum(s.passed for s in executed), sum(s.failed for s in executed)
    smoke = next((r for r in perf if r.tool == "k6" and r.scenario == "smoke"), None)
    now = dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    history.append(
        {
            "date": now,
            "commit": args.commit,
            "tests": sum(s.tests for s in executed),
            "passed": passed,
            "failed": failed,
            "pass_rate": passed / (passed + failed) if passed + failed else None,
            "k6_smoke_p95": smoke.p95_ms if smoke else None,
            "run_url": args.run_url,
        }
    )
    history = history[-HISTORY_LIMIT:]
    (args.out / "history.json").write_text(json.dumps(history, indent=2))
    (args.out / "summary.json").write_text(
        json.dumps(
            {
                "suites": [s.__dict__ | {"failures": [f.__dict__ for f in s.failures]} for s in suites],
                "performance": [r.__dict__ for r in perf],
                "pacts": pacts,
            },
            indent=2,
            default=str,
        )
    )
    page = render(
        suites,
        perf,
        pacts,
        evidence,
        links,
        history,
        {"generated": now, "commit": args.commit, "run_url": args.run_url},
    )
    (args.out / "index.html").write_text(page, encoding="utf-8")
    print(
        f"dashboard: {args.out / 'index.html'} ({sum(s.tests for s in executed)} tests from {len(executed)} suites, {len(perf)} performance runs)"
    )


if __name__ == "__main__":
    main()
