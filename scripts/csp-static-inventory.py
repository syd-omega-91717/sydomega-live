#!/usr/bin/env python3
"""Read-only recursive CSP and external-origin inventory for the SYD OMEGA site.

The report supports a staged CSP migration. It does not modify policy or claim
to capture runtime-computed URLs, browser network traffic, or every dependency.
Run: python3 scripts/csp-static-inventory.py [--root PATH] [--config PATH] [--format json|markdown]
"""
from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

URL_RE = re.compile(r"(?<![A-Za-z0-9])(?:https?|wss?)://[^\s\"'<>]+", re.I)
SCRIPT_RE = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
SRC_RE = re.compile(r"\bsrc\s*=", re.I)
EVENT_RE = re.compile(r"(?<![\w:-])on[a-z][a-z0-9_-]*\s*=", re.I)
TRAILING_URL_PUNCTUATION = ".,;:!?)\]}"
SOURCE_SUFFIXES = {".html", ".js", ".mjs", ".css"}
EXCLUDED_DIRS = {".git", "node_modules", ".vercel", ".cache", "public", "dist", "build"}


def _origin(raw_url: str) -> str | None:
    candidate = raw_url.rstrip(TRAILING_URL_PUNCTUATION)
    try:
        parsed = urlsplit(candidate)
        scheme = parsed.scheme.lower()
        if scheme not in {"http", "https", "ws", "wss"} or not parsed.hostname:
            return None
        if parsed.username or parsed.password:
            return None
        host = parsed.hostname.lower()
        port = parsed.port
        default_port = {"http": 80, "https": 443, "ws": 80, "wss": 443}.get(scheme)
        authority = host if port is None or port == default_port else f"{host}:{port}"
        return f"{scheme}://{authority}"
    except ValueError:
        return None


def _source_files(root: Path) -> list[Path]:
    files = []
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SOURCE_SUFFIXES:
            continue
        relative_parts = path.relative_to(root).parts[:-1]
        if EXCLUDED_DIRS.intersection(relative_parts):
            continue
        files.append(path)
    return sorted(files)


def _csp_from_config(config_path: Path) -> list[dict[str, object]]:
    if not config_path.is_file():
        return []
    try:
        config = json.loads(config_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    if not isinstance(config, dict):
        return []
    policies = []
    for group in config.get("headers", []):
        if not isinstance(group, dict):
            continue
        source = group.get("source", "")
        for header in group.get("headers", []):
            if not isinstance(header, dict) or header.get("key", "").lower() != "content-security-policy":
                continue
            directives = {}
            for directive in header.get("value", "").split(";"):
                tokens = directive.split()
                if tokens:
                    directives[tokens[0]] = tokens[1:]
            policies.append({"source": source, "directives": directives})
    return policies


def build_inventory(root: Path, config_path: Path | None = None) -> dict[str, object]:
    root = root.resolve()
    source_files = _source_files(root)
    html_files = [path for path in source_files if path.suffix.lower() == ".html"]
    javascript_files = [path for path in source_files if path.suffix.lower() in {".js", ".mjs"}]
    css_files = [path for path in source_files if path.suffix.lower() == ".css"]
    origins: Counter[str] = Counter()
    origin_files: dict[str, set[str]] = {}
    inline_script_blocks = 0
    inline_event_handlers = 0
    javascript_urls = 0
    scanned_files = 0

    for path in source_files:
        try:
            content = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        scanned_files += 1
        relative = path.relative_to(root).as_posix()
        for raw_url in URL_RE.findall(content):
            origin = _origin(raw_url)
            if origin:
                origins[origin] += 1
                origin_files.setdefault(origin, set()).add(relative)
        if path.suffix.lower() == ".html":
            inline_script_blocks += sum(
                1 for attrs, body in SCRIPT_RE.findall(content)
                if not SRC_RE.search(attrs) and body.strip()
            )
            inline_event_handlers += len(EVENT_RE.findall(content))
            javascript_urls += len(
                re.findall(r"\b(?:href|src)\s*=\s*[\"']\s*javascript:", content, re.I)
            )

    selected_config = (config_path or (root / "vercel.json")).resolve()
    return {
        "scope": "recursive HTML, JavaScript, MJS and CSS source plus the selected Vercel CSP configuration",
        "limitations": [
            "Static source inventory only; it does not observe browser runtime requests.",
            "Computed URLs, URLs assembled from fragments, fetched configuration, and dependencies loaded indirectly may be missed.",
            "Origin counts are textual occurrences and may include comments or examples.",
            "Generated output directories are excluded when scanning a repository root; pass the built output directory as --root to inspect it directly.",
            "This tool is advisory and does not change or enforce Content Security Policy.",
        ],
        "files": {
            "html": len(html_files),
            "javascript": len(javascript_files),
            "css": len(css_files),
            "scanned": scanned_files,
        },
        "config_path": str(selected_config),
        "csp_policies": _csp_from_config(selected_config),
        "html_risk_indicators": {
            "inline_script_blocks": inline_script_blocks,
            "inline_event_handler_attributes": inline_event_handlers,
            "javascript_scheme_attributes": javascript_urls,
        },
        "external_literal_origins": [
            {"origin": origin, "occurrences": count, "files": sorted(origin_files[origin])}
            for origin, count in sorted(origins.items())
        ],
    }


def render_markdown(report: dict[str, object]) -> str:
    files = report["files"]
    risks = report["html_risk_indicators"]
    lines = [
        "# Static CSP and External-Origin Inventory", "",
        f"Scope: {report['scope']}.", "",
        f"Configuration: `{report['config_path']}`.", "",
        "## Source coverage", "",
        f"- HTML files: {files['html']}",
        f"- JavaScript/MJS files: {files['javascript']}",
        f"- CSS files: {files['css']}",
        f"- Files scanned: {files['scanned']}", "",
        "## HTML migration indicators", "",
        f"- Inline script blocks: {risks['inline_script_blocks']}",
        f"- Inline event-handler attributes: {risks['inline_event_handler_attributes']}",
        f"- javascript: URL attributes: {risks['javascript_scheme_attributes']}", "",
        "## CSP policy from configuration", "",
    ]
    if report["csp_policies"]:
        for policy in report["csp_policies"]:
            lines.append(f"### Source: {policy['source']}")
            for directive, sources in policy["directives"].items():
                lines.append(f"- {directive}: {' '.join(sources)}")
            lines.append("")
    else:
        lines.extend(["No parseable Content-Security-Policy header was found.", ""])
    lines.extend(["## External literal origins", ""])
    if report["external_literal_origins"]:
        lines.extend(["| Origin | Occurrences | Source files |", "|---|---:|---|"])
        for item in report["external_literal_origins"]:
            lines.append(f"| {item['origin']} | {item['occurrences']} | {', '.join(item['files'])} |")
    else:
        lines.append("No literal external origins found in the scanned files.")
    lines.extend(["", "## Limitations", ""])
    lines.extend(f"- {item}" for item in report["limitations"])
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--config", type=Path, help="Vercel config path (defaults to ROOT/vercel.json)")
    parser.add_argument("--format", choices=("json", "markdown"), default="markdown")
    args = parser.parse_args()
    report = build_inventory(args.root.resolve(), args.config.resolve() if args.config else None)
    if args.format == "json":
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        print(render_markdown(report))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
