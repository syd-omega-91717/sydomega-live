#!/usr/bin/env python3
"""Validate the production security-header contract in vercel.json.

Also holds the CSP host list narrow: script-src/style-src/font-src may not
name a third-party code CDN (esm.sh, unpkg.com, cdn.jsdelivr.net), in the
vercel.json header or in any page's <meta http-equiv> CSP. Every library is
self-hosted in /vendor/, so a CDN host there is only ever attack surface --
and a meta CSP is enforced alongside the header, so it must stay narrow too.
"""
from __future__ import annotations

import sys as _sys
if "--help" in _sys.argv[1:] or "-h" in _sys.argv[1:]:
    print(__doc__.strip())
    raise SystemExit(0)
import json
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "vercel.json"
REQUIRED = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Permissions-Policy": None,
    "Content-Security-Policy": None,
}
CSP_REQUIRED = (
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "connect-src 'self'",
    "form-action 'self'",
)
CLOUDFLARE_ANALYTICS_SCRIPT_ORIGIN = "https://static.cloudflareinsights.com"
# Third-party code CDNs. Nothing loads from them since /vendor/ took over, so
# allowing them only widens what an injected <script src> could pull in.
FORBIDDEN_CODE_HOSTS = ("esm.sh", "unpkg.com", "cdn.jsdelivr.net")
CODE_DIRECTIVES = ("script-src", "style-src", "font-src", "default-src")
import re as _re
# content= holds 'self' etc., so match up to the SAME quote that opened it.
META_CSP_RE = _re.compile(
    r'<meta[^>]+http-equiv=["\']Content-Security-Policy["\'][^>]*content=(["\'])(.*?)\1', _re.I | _re.S)


def csp_host_errors(csp: str, where: str) -> list[str]:
    errors = []
    for part in csp.split(";"):
        tokens = part.split()
        if not tokens or tokens[0] not in CODE_DIRECTIVES:
            continue
        for host in FORBIDDEN_CODE_HOSTS:
            if any(host in t for t in tokens[1:]):
                errors.append(f"{where}: {tokens[0]} allows third-party CDN {host}")
    return errors
def header_rule_errors(data: dict) -> list[str]:
    """Ensure the release identity manifest cannot inherit generic JSON caching."""
    rules = data.get("headers", [])
    release_indexes = [
        i for i, rule in enumerate(rules)
        if rule.get("source") == "/.well-known/omega-release.json"
    ]
    asset_indexes = [
        i for i, rule in enumerate(rules)
        if rule.get("source", "").startswith("/(.*)")
        and any(
            h.get("key", "").lower() == "cache-control"
            and h.get("value", "").startswith("public, max-age=3600")
            for h in rule.get("headers", [])
        )
    ]
    errors = []
    if len(release_indexes) != 1:
        errors.append("release manifest must have exactly one explicit cache rule")
    else:
        release_rule = rules[release_indexes[0]]
        values = [
            h.get("value", "") for h in release_rule.get("headers", [])
            if h.get("key", "").lower() == "cache-control"
        ]
        if values != ["no-store, no-cache, must-revalidate, max-age=0"]:
            errors.append("release manifest Cache-Control must be no-store")
        if asset_indexes and release_indexes[0] < max(asset_indexes):
            errors.append("release manifest cache rule must follow generic asset cache rules")
    return errors


def main() -> int:
    if not CONFIG.exists():
        print("SECURITY HEADERS CONTRACT FAILED: vercel.json missing")
        return 1
    data = json.loads(CONFIG.read_text(encoding="utf-8"))
    headers = {}
    for group in data.get("headers", []):
        for item in group.get("headers", []):
            headers[item.get("key")] = item.get("value", "")
    errors = header_rule_errors(data)
    for key, expected in REQUIRED.items():
        value = headers.get(key)
        if value is None:
            errors.append(f"missing {key}")
        elif expected is not None and value != expected:
            errors.append(f"{key} has unexpected value")
    csp = headers.get("Content-Security-Policy", "")
    for directive in CSP_REQUIRED:
        if directive not in csp:
            errors.append(f"CSP missing {directive}")
    script_sources = {}
    connect_sources = {}
    for part in csp.split(";"):
        tokens = part.split()
        if tokens and tokens[0] == "script-src":
            script_sources = set(tokens[1:])
        elif tokens and tokens[0] == "connect-src":
            connect_sources = set(tokens[1:])
    if CLOUDFLARE_ANALYTICS_SCRIPT_ORIGIN not in script_sources:
        errors.append("CSP script-src must allow the Cloudflare Web Analytics beacon origin")
    if "'self'" not in connect_sources:
        errors.append("CSP connect-src must retain 'self' for proxied Cloudflare Web Analytics RUM")
    errors += csp_host_errors(csp, "vercel.json")
    for page in sorted(ROOT.glob("*.html")):
        for _q, meta in META_CSP_RE.findall(page.read_text(encoding="utf-8", errors="ignore")):
            errors += csp_host_errors(meta, page.name)
            meta_directives = {}
            for part in meta.split(";"):
                tokens = part.split()
                if tokens:
                    meta_directives[tokens[0]] = set(tokens[1:])
            if (
                "script-src" in meta_directives
                and CLOUDFLARE_ANALYTICS_SCRIPT_ORIGIN not in meta_directives["script-src"]
            ):
                errors.append(f"{page.name}: meta CSP script-src blocks Cloudflare Web Analytics")
            if "connect-src" in meta_directives and "'self'" not in meta_directives["connect-src"]:
                errors.append(f"{page.name}: meta CSP connect-src blocks proxied Cloudflare Web Analytics RUM")
    if errors:
        print("SECURITY HEADERS CONTRACT FAILED")
        for error in errors:
            print(" - " + error)
        return 1
    print("SECURITY HEADERS CONTRACT PASSED")
    return 0
if __name__ == "__main__":
    raise SystemExit(main())
