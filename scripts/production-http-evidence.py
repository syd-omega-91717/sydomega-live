#!/usr/bin/env python3
"""Read-only independent production evidence probe for SYD OMEGA 91717.

Checks public HTTPS delivery, release-manifest validity/parity, and critical
response headers. It does not deploy, authenticate, mutate data, or claim that
signed-in flows work. Run with --expected-sha to verify a specific release.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import http.client
import html
import json
import math
import os
import re
import ssl
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlparse

DEFAULT_ORIGINS = ("https://sydomega.com", "https://www.sydomega.com", "https://sydomega.pages.dev")
RELEASE_PATH = "/.well-known/omega-release.json"
DEFAULT_PUBLIC_EDGE_FEED_URL = "https://ydqhzvvoyufiiqvzcjns.supabase.co/functions/v1/intel-feed"
PUBLIC_EDGE_FEED_MAX_AGE_SECONDS = 900
BRAND_MARKER = b"SYD OMEGA 91717"
CRITICAL_ROUTES = (
    "/account.html",
    "/profile.html",
    "/world.html",
    "/news.html",
    "/media.html",
    "/privacy.html",
    "/terms.html",
    "/vault.html",
)
REQUIRED_HEADERS = {
    "content-security-policy": "CSP",
    "strict-transport-security": "HSTS",
    "x-content-type-options": "X-Content-Type-Options",
    "x-frame-options": "X-Frame-Options",
    "referrer-policy": "Referrer-Policy",
}
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def fetch(
    url: str,
    timeout: float = 8.0,
    allowed_hosts: set[str] | None = None,
) -> tuple[int, dict[str, str], bytes, str]:
    """Fetch an HTTPS URL with bounded, host-allowlisted redirects.

    Using HTTPSConnection directly avoids urllib's support for file:// URLs.
    Redirects are followed only over HTTPS and only to an explicitly permitted
    host; callers pass the complete set of hosts being audited.
    """
    current = url
    permitted = {host.lower() for host in allowed_hosts} if allowed_hosts else None
    for _ in range(6):
        parsed = urlparse(current)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("only credential-free HTTPS URLs are allowed")
        permitted_hosts = permitted or {parsed.hostname.lower()}
        if parsed.hostname.lower() not in permitted_hosts:
            raise ValueError("request host is not allowlisted")
        path = parsed.path or "/"
        if parsed.query:
            path += "?" + parsed.query
        # Narrow false-positive exception: Python 3.12 uses the default CA/hostname-verifying
        # SSL context here; HTTPS-only URLs and allowlisted redirect hosts are enforced above.
        # Regression tests pin these transport controls. Do not remove the explicit context.
        # nosemgrep: python.lang.security.audit.httpsconnection-detected.httpsconnection-detected
        connection = http.client.HTTPSConnection(
            parsed.hostname,
            parsed.port or 443,
            timeout=timeout,
            context=ssl.create_default_context(),
        )
        try:
            connection.request(
                "GET",
                path,
                headers={
                    "User-Agent": "SYD-OMEGA-Production-Evidence/1.0",
                    "Accept": "text/html,application/json",
                },
            )
            response = connection.getresponse()
            status = int(response.status)
            headers = {key.lower(): value.strip() for key, value in response.getheaders()}
            body = response.read(2_000_001)
            location = response.getheader("Location")
        finally:
            connection.close()
        if status in (301, 302, 303, 307, 308) and location:
            current = urljoin(current, location)
            continue
        return status, headers, body, current
    raise ValueError("too many HTTPS redirects")


def build_evidence_metadata(
    origins: list[str],
    expected_sha: str | None,
    environ: dict[str, str] | None = None,
    now: datetime | None = None,
) -> dict:
    """Build a non-secret, freshness-bounded provenance envelope for this probe."""
    environment = os.environ if environ is None else environ
    observed = now or datetime.now(timezone.utc)
    if observed.tzinfo is None:
        raise ValueError("evidence timestamp must be timezone-aware")
    observed = observed.astimezone(timezone.utc)
    production_hosts = {"sydomega.com", "www.sydomega.com", "sydomega.pages.dev"}
    hosts = {
        parsed.hostname.lower()
        for origin in origins
        if (parsed := urlparse(origin.rstrip("/"))).hostname
    }
    run_id = environment.get("GITHUB_RUN_ID", "")
    attempt = environment.get("GITHUB_RUN_ATTEMPT", "")
    correlation_id = (
        f"github-actions:{run_id}:{attempt}"
        if run_id and attempt
        else f"local-cli:{observed.strftime('%Y%m%dT%H%M%S.%fZ')}"
    )
    fresh_until = observed + timedelta(seconds=43_200)
    return {
        "schema_version": 1,
        "source": "github-actions" if run_id else "local-cli",
        "source_workflow": ".github/workflows/production-http-evidence.yml" if run_id else None,
        "environment": "production" if hosts and hosts.issubset(production_hosts) else "custom",
        "observed_at_utc": observed.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "fresh_until_utc": fresh_until.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "freshness_ttl_seconds": 43_200,
        "freshness_state_at_creation": "FRESH",
        "commit_sha": environment.get("GITHUB_SHA") or expected_sha,
        "correlation_id": correlation_id,
        "workflow_run_id": run_id or None,
        "workflow_run_attempt": attempt or None,
    }


def has_platform_title(body: bytes) -> bool:
    """Return true only when the HTML title itself identifies this platform."""
    document = body.decode("utf-8", errors="replace")
    match = re.search(r"<title\b[^>]*>(.*?)</title\s*>", document, re.IGNORECASE | re.DOTALL)
    if not match:
        return False
    title = html.unescape(re.sub(r"<[^>]+>", "", match.group(1)))
    return BRAND_MARKER.decode("ascii") in title.upper()


def audit_public_edge_feed(url: str = DEFAULT_PUBLIC_EDGE_FEED_URL, opener=fetch, now: datetime | None = None) -> dict:
    """Probe the public Hacker News Edge Function without credentials or data writes."""
    observed = now or datetime.now(timezone.utc)
    if observed.tzinfo is None or observed.utcoffset() is None:
        raise ValueError("public feed probe time must be timezone-aware")
    observed = observed.astimezone(timezone.utc)
    try:
        parsed = urlparse(url)
    except ValueError:
        parsed = urlparse("")
    result = {
        "endpoint": url,
        "checks": [],
        "failures": [],
        "item_count": None,
        "fresh_items_count": 0,
        "newest_item_age_h": None,
        "oldest_item_age_h": None,
        "truth_state": "UNAVAILABLE",
        "fetched_at": None,
        "age_seconds": None,
    }

    def check(name: str, passed: bool, detail: str) -> None:
        result["checks"].append({"name": name, "passed": bool(passed), "detail": detail})
        if not passed:
            result["failures"].append({"name": name, "detail": detail})

    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        check("feed_url", False, "feed URL must be credential-free HTTPS")
        result["passed"] = False
        result["truth_state"] = "BLOCKED"
        return result
    check("feed_url", True, "credential-free HTTPS endpoint")
    try:
        status, headers, body, final_url = opener(url)
    except (http.client.HTTPException, HTTPError, URLError, TimeoutError, OSError, ValueError) as exc:
        check("feed_request", False, f"{type(exc).__name__}: {exc}")
        result["passed"] = False
        return result

    final = urlparse(final_url)
    check("feed_http", status == 200, f"status={status}")
    check("feed_redirect_https", final.scheme == "https", f"scheme={final.scheme or 'missing'}")
    check(
        "feed_redirect_host",
        bool(final.hostname and final.hostname.lower() == parsed.hostname.lower()),
        f"host={final.hostname or 'missing'}",
    )
    check(
        "feed_json",
        "application/json" in headers.get("content-type", "").lower(),
        f"content_type={headers.get('content-type', 'missing')}",
    )
    allow_origin = headers.get("access-control-allow-origin", "").strip()
    check(
        "feed_cors",
        allow_origin in {"*", "https://sydomega.com", "https://www.sydomega.com"},
        f"allow_origin={allow_origin or 'missing'}",
    )
    try:
        payload = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        payload = None
    shape_ok = isinstance(payload, dict) and isinstance(payload.get("items"), list)
    check("feed_payload_schema", shape_ok, "JSON object with items array" if shape_ok else "invalid JSON or items array missing")
    if not shape_ok:
        result["passed"] = False
        result["truth_state"] = "BLOCKED"
        return result

    items = payload["items"]
    result["item_count"] = len(items)
    check("feed_item_limit", len(items) <= 15, f"items={len(items)} max=15")
    fetched_raw = payload.get("fetched_at")
    try:
        fetched_at = datetime.fromisoformat(str(fetched_raw).replace("Z", "+00:00"))
        if fetched_at.tzinfo is None or fetched_at.utcoffset() is None:
            raise ValueError("timezone missing")
        fetched_at = fetched_at.astimezone(timezone.utc)
        age_seconds = (observed - fetched_at).total_seconds()
        result["fetched_at"] = fetched_at.isoformat().replace("+00:00", "Z")
        result["age_seconds"] = round(age_seconds, 1)
        fresh = -300 <= age_seconds <= PUBLIC_EDGE_FEED_MAX_AGE_SECONDS
    except (TypeError, ValueError):
        fetched_at = None
        age_seconds = None
        fresh = False
    check(
        "feed_freshness",
        fresh,
        f"age_seconds={round(age_seconds, 1) if age_seconds is not None else 'invalid'} max_age={PUBLIC_EDGE_FEED_MAX_AGE_SECONDS}",
    )

    item_errors = []
    item_ages = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            item_errors.append(f"item_{index}_not_object")
            continue
        title = item.get("title")
        raw_url = item.get("url")
        try:
            parsed_item = urlparse(raw_url) if isinstance(raw_url, str) else None
        except ValueError:
            parsed_item = None
        valid_url = bool(
            parsed_item
            and parsed_item.scheme in {"http", "https"}
            and parsed_item.hostname
            and not parsed_item.username
            and not parsed_item.password
        )
        if not isinstance(title, str) or not title.strip():
            item_errors.append(f"item_{index}_title")
        if not valid_url:
            item_errors.append(f"item_{index}_url")
        if item.get("source") != "Hacker News":
            item_errors.append(f"item_{index}_source")
        for field in ("points", "comments", "age_h"):
            value = item.get(field)
            if field in {"points", "comments"}:
                valid_number = isinstance(value, int) and not isinstance(value, bool) and value >= 0
            else:
                valid_number = (
                    isinstance(value, (int, float))
                    and not isinstance(value, bool)
                    and value >= 0
                    and (not isinstance(value, float) or math.isfinite(value))
                )
                if valid_number:
                    item_ages.append(float(value))
            if not valid_number:
                item_errors.append(f"item_{index}_{field}")
    check(
        "feed_item_schema",
        not item_errors,
        f"valid_items={len(items)}" if not item_errors else ",".join(item_errors[:10]),
    )
    if item_ages:
        result["fresh_items_count"] = sum(1 for age in item_ages if age <= 24)
        result["newest_item_age_h"] = round(min(item_ages), 1)
        result["oldest_item_age_h"] = round(max(item_ages), 1)
    result["passed"] = not result["failures"]
    if not result["passed"]:
        result["truth_state"] = "UNAVAILABLE" if not fresh else "BLOCKED"
    elif not items:
        result["truth_state"] = "UNAVAILABLE"
    elif result["fresh_items_count"] > 0:
        result["truth_state"] = "LIVE"
    else:
        result["truth_state"] = "PARTIAL"
    return result


def audit_origin(base_url: str, expected_sha: str | None = None, opener=fetch, allowed_hosts: set[str] | None = None) -> dict:
    base = base_url.rstrip("/")
    parsed = urlparse(base)
    result = {"origin": base, "checks": [], "failures": [], "manifest": None}

    def check(name: str, passed: bool, detail: str) -> None:
        result["checks"].append({"name": name, "passed": bool(passed), "detail": detail})
        if not passed:
            result["failures"].append({"name": name, "detail": detail})

    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        check("origin_url", False, "origin must be an HTTPS URL without embedded credentials")
        result["passed"] = False
        return result
    check("origin_url", True, "HTTPS origin syntax is valid")

    try:
        started = time.perf_counter()
        status, headers, body, final_url = opener(base + "/")
        root_latency_ms = round((time.perf_counter() - started) * 1000, 1)
        result["root_latency_ms"] = root_latency_ms
        final = urlparse(final_url)
        check("root_http", 200 <= status < 300, f"status={status}")
        check("redirect_stays_https", final.scheme == "https", f"final_url={final_url}")
        permitted_hosts = allowed_hosts or {parsed.hostname.lower()}
        check("redirect_host_allowed", bool(final.hostname and final.hostname.lower() in permitted_hosts), f"final_host={final.hostname or 'missing'}")
        check("root_html", "text/html" in headers.get("content-type", "").lower(), f"content_type={headers.get('content-type', 'missing')}")
        html_marker = b"<!doctype html" in body.lower() or b"<html" in body.lower()
        check("root_html_marker", html_marker, "HTML document marker present" if html_marker else "HTML document marker missing")
        brand_identity = has_platform_title(body)
        check("root_omega_identity", brand_identity, "SYD OMEGA title marker present" if brand_identity else "SYD OMEGA title marker missing")
        for header, label in REQUIRED_HEADERS.items():
            value = headers.get(header, "")
            check("header_" + header.replace("-", "_"), bool(value), f"{label}={'present' if value else 'missing'}")

        # HTTP 200 alone is not proof of the correct application. Probe a small,
        # stable set of public critical routes and verify each HTML title carries
        # the platform identity marker. This catches provider error pages and
        # wrong-site fallbacks that otherwise appear healthy at the transport layer.
        for route in CRITICAL_ROUTES:
            route_id = route.strip("/").removesuffix(".html").replace("-", "_")
            route_url = urljoin(base + "/", route.lstrip("/"))
            try:
                route_started = time.perf_counter()
                route_status, route_headers, route_body, route_final_url = opener(route_url)
                route_latency_ms = round((time.perf_counter() - route_started) * 1000, 1)
                result.setdefault("route_latency_ms", {})[route] = route_latency_ms
                route_final = urlparse(route_final_url)
                check(f"critical_route_{route_id}_http", route_status == 200, f"status={route_status}")
                check(f"critical_route_{route_id}_https", route_final.scheme == "https", f"final_scheme={route_final.scheme or 'missing'}")
                check(
                    f"critical_route_{route_id}_host",
                    bool(route_final.hostname and route_final.hostname.lower() in permitted_hosts),
                    f"final_host={route_final.hostname or 'missing'}",
                )
                route_html = "text/html" in route_headers.get("content-type", "").lower()
                check(f"critical_route_{route_id}_html", route_html, f"content_type={route_headers.get('content-type', 'missing')}")
                route_identity = has_platform_title(route_body)
                check(
                    f"critical_route_{route_id}_identity",
                    route_identity,
                    "SYD OMEGA title marker present" if route_identity else "SYD OMEGA title marker missing",
                )
            except (http.client.HTTPException, HTTPError, URLError, TimeoutError, OSError, ValueError) as exc:
                check(f"critical_route_{route_id}_request", False, f"{type(exc).__name__}: {exc}")
    except (http.client.HTTPException, TimeoutError, OSError, ValueError) as exc:
        check("root_request", False, f"{type(exc).__name__}: {exc}")
        result["passed"] = False
        return result

    manifest_url = urljoin(base + "/", RELEASE_PATH.lstrip("/"))
    try:
        status, headers, body, final_url = opener(manifest_url)
        final = urlparse(final_url)
        check("manifest_http", status == 200, f"status={status}")
        check("manifest_redirect_stays_https", final.scheme == "https", f"final_url={final_url}")
        permitted_hosts = allowed_hosts or {parsed.hostname.lower()}
        check("manifest_redirect_host_allowed", bool(final.hostname and final.hostname.lower() in permitted_hosts), f"final_host={final.hostname or 'missing'}")
        check("manifest_json", "application/json" in headers.get("content-type", "").lower(), f"content_type={headers.get('content-type', 'missing')}")
        cache = headers.get("cache-control", "").lower()
        check("manifest_not_cached", "no-store" in cache or "no-cache" in cache, f"cache_control={cache or 'missing'}")
        try:
            manifest = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            manifest = None
            check("manifest_schema", False, f"invalid JSON: {exc}")
        if manifest is not None:
            valid = (
                isinstance(manifest, dict)
                and manifest.get("schema_version") == 1
                and manifest.get("project") == "SYD OMEGA 91717"
                and isinstance(manifest.get("commit_sha"), str)
                and bool(SHA_RE.fullmatch(manifest["commit_sha"]))
            )
            check("manifest_schema", valid, "schema/project/40-character commit SHA validated" if valid else "schema, project, or commit SHA is invalid")
            result["manifest"] = {
                "commit_sha": manifest.get("commit_sha"),
                "ref": manifest.get("ref"),
                "source": manifest.get("source"),
            }
            if expected_sha:
                actual = manifest.get("commit_sha")
                check("expected_release_sha", actual == expected_sha, f"expected={expected_sha} actual={actual}")
    except (HTTPError, URLError, TimeoutError, OSError, ValueError) as exc:
        check("manifest_request", False, f"{type(exc).__name__}: {exc}")

    result["passed"] = not result["failures"]
    return result


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", action="append", dest="origins", help="HTTPS origin to probe; repeat for cross-host parity")
    parser.add_argument("--expected-sha", help="expected 40-character release commit SHA")
    parser.add_argument("--timeout", type=float, default=8.0, help="per-request timeout in seconds (default: 8)")
    parser.add_argument("--public-edge-feed-url", default=DEFAULT_PUBLIC_EDGE_FEED_URL, help="public Edge Function feed URL to probe")
    parser.add_argument("--skip-public-edge-feed", action="store_true", help="skip the public feed probe (tests/custom audits only)")
    parser.add_argument("--json", action="store_true", help="emit machine-readable JSON")
    args = parser.parse_args(argv)

    expected = args.expected_sha.lower() if args.expected_sha else None
    if expected and not SHA_RE.fullmatch(expected):
        parser.error("--expected-sha must be a 40-character hexadecimal commit SHA")
    origins = args.origins or list(DEFAULT_ORIGINS)
    allowed_hosts = {urlparse(origin.rstrip("/")).hostname.lower() for origin in origins if urlparse(origin.rstrip("/")).hostname}
    results = []
    for origin in origins:
        def timed_fetch(url: str, timeout: float = args.timeout):
            return fetch(url, timeout=timeout, allowed_hosts=allowed_hosts)
        results.append(audit_origin(origin, expected, timed_fetch, allowed_hosts=allowed_hosts))

    feed_results = []
    if not args.skip_public_edge_feed:
        try:
            feed_host = urlparse(args.public_edge_feed_url).hostname
        except ValueError:
            feed_host = None
        feed_allowed_hosts = {feed_host.lower()} if feed_host else set()
        def feed_fetch(url: str, timeout: float = args.timeout):
            return fetch(url, timeout=timeout, allowed_hosts=feed_allowed_hosts)
        feed_results.append(audit_public_edge_feed(args.public_edge_feed_url, feed_fetch))

    manifests = [item["manifest"] for item in results if item.get("manifest")]
    if len(results) > 1 and len(manifests) == len(results):
        shas = {item.get("commit_sha") for item in manifests}
        parity = len(shas) == 1
        for item in results:
            item["checks"].append({"name": "cross_origin_release_parity", "passed": parity, "detail": "all supplied origins serve the same commit" if parity else "origins serve different commit SHAs"})
            if not parity:
                item["failures"].append({"name": "cross_origin_release_parity", "detail": "origins serve different commit SHAs"})
                item["passed"] = False

    observed_at = datetime.now(timezone.utc)
    report = {
        "schema_version": 1,
        "observed_at": observed_at.isoformat().replace("+00:00", "Z"),
        "evidence": build_evidence_metadata(origins, expected, os.environ, observed_at),
        "probe": "SYD OMEGA 91717 independent production evidence",
        "read_only": True,
        "origins_checked": len(results),
        "public_edge_feeds_checked": len(feed_results),
        "passed": all(item["passed"] for item in results) and all(item["passed"] for item in feed_results),
        "results": results,
        "public_edge_feeds": feed_results,
    }
    if args.json:
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        for item in results:
            print(f"ORIGIN {'PASS' if item['passed'] else 'FAIL'} {item['origin']}")
            for check_item in item["checks"]:
                print(f"  {'PASS' if check_item['passed'] else 'FAIL'} {check_item['name']}: {check_item['detail']}")
        for item in feed_results:
            print(f"PUBLIC_EDGE_FEED {'PASS' if item['passed'] else 'FAIL'} {item['endpoint']} truth_state={item['truth_state']} items={item['item_count']}")
            for check_item in item["checks"]:
                print(f"  {'PASS' if check_item['passed'] else 'FAIL'} {check_item['name']}: {check_item['detail']}")
        print(f"PRODUCTION_EVIDENCE={'PASS' if report['passed'] else 'FAIL'} origins={len(results)} feeds={len(feed_results)}")
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
