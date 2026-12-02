#!/usr/bin/env python3
"""Verify the production Git LFS showreel is the real MP4, not a text pointer."""
from __future__ import annotations

import argparse
import hashlib
import json
from urllib.parse import urljoin, urlsplit

try:
    import requests
except ImportError:
    requests = None

ASSET_PATH = "/assets/large/agents/agents-showreel.mp4"
EXPECTED_SIZE = 2_539_557
EXPECTED_SHA256 = "4c01abf07ebd9ca05a11ee0fd5a272dd0a3a8cca46d3ffe7b638249212700036"
ALLOWED_HOSTS = {"sydomega.com", "www.sydomega.com"}
MAX_REDIRECTS = 5
HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36",
    "Accept": "video/mp4,*/*",
    "Accept-Encoding": "identity",
    "Cache-Control": "no-cache",
}


def validate_base_url(value: str) -> str:
    try:
        parts = urlsplit(value)
        port = parts.port
    except (TypeError, ValueError) as exc:
        raise ValueError("invalid production media base URL") from exc
    host = (parts.hostname or "").lower()
    if (
        parts.scheme.lower() != "https"
        or host not in ALLOWED_HOSTS
        or parts.username is not None
        or parts.password is not None
        or port not in (None, 443)
        or parts.path not in ("", "/")
        or parts.query
        or parts.fragment
    ):
        raise ValueError("media base URL must be an approved HTTPS production hostname")
    return f"https://{host}"


def _same_origin(url: str, origin: tuple[str, int]) -> bool:
    try:
        parts = urlsplit(url)
        port = parts.port if parts.port is not None else 443
    except ValueError:
        return False
    return (
        parts.scheme.lower() == "https"
        and (parts.hostname or "").lower() == origin[0]
        and port == origin[1]
        and parts.username is None
        and parts.password is None
    )


def verify_asset(base_url: str, timeout: int = 20) -> dict:
    """Stream and hash the complete bounded asset, following same-origin redirects only."""
    try:
        base = validate_base_url(base_url)
    except ValueError as exc:
        return {"ok": False, "base_url": str(base_url), "error": str(exc)}
    if requests is None:
        return {"ok": False, "base_url": base, "error": "requests dependency is not installed"}

    asset_url = urljoin(base + "/", ASSET_PATH.lstrip("/"))
    origin = (urlsplit(base).hostname or "", 443)
    session = requests.Session()
    session.trust_env = False
    response = None
    try:
        current = asset_url
        for redirect_count in range(MAX_REDIRECTS + 1):
            response = session.get(
                current,
                headers=HEADERS,
                timeout=timeout,
                allow_redirects=False,
                stream=True,
                verify=True,
            )
            if response.status_code in {301, 302, 303, 307, 308}:
                location = response.headers.get("Location")
                response.close()
                response = None
                if not location:
                    return {"ok": False, "base_url": base, "url": current, "error": "redirect_without_location"}
                if redirect_count >= MAX_REDIRECTS:
                    return {"ok": False, "base_url": base, "url": current, "error": "redirect_limit_exceeded"}
                next_url = urljoin(current, location)
                if not _same_origin(next_url, origin):
                    return {"ok": False, "base_url": base, "url": current, "error": "cross_origin_redirect_blocked"}
                current = next_url
                continue
            break
        if response is None:
            return {"ok": False, "base_url": base, "url": current, "error": "response_unavailable"}

        content_type = response.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if response.status_code != 200:
            return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "error": "unexpected_http_status"}
        if content_type != "video/mp4":
            return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "error": "unexpected_content_type"}

        declared_length = response.headers.get("Content-Length")
        if declared_length is not None:
            try:
                if int(declared_length) != EXPECTED_SIZE:
                    return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "declared_bytes": declared_length, "error": "content_length_mismatch"}
            except ValueError:
                return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "error": "invalid_content_length"}

        digest = hashlib.sha256()
        byte_count = 0
        for chunk in response.iter_content(chunk_size=64 * 1024):
            if not chunk:
                continue
            byte_count += len(chunk)
            if byte_count > EXPECTED_SIZE:
                return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "bytes": byte_count, "error": "asset_exceeds_expected_size"}
            digest.update(chunk)

        sha256 = digest.hexdigest()
        if byte_count != EXPECTED_SIZE:
            return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "bytes": byte_count, "sha256": sha256, "error": "asset_size_mismatch"}
        if sha256 != EXPECTED_SHA256:
            return {"ok": False, "base_url": base, "url": current, "status": response.status_code, "content_type": content_type, "bytes": byte_count, "sha256": sha256, "error": "asset_sha256_mismatch"}
        return {
            "ok": True,
            "base_url": base,
            "url": current,
            "status": response.status_code,
            "content_type": content_type,
            "bytes": byte_count,
            "sha256": sha256,
        }
    except requests.RequestException as exc:
        return {"ok": False, "base_url": base, "url": asset_url, "error": type(exc).__name__}
    finally:
        if response is not None:
            response.close()
        session.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="https://sydomega.com")
    parser.add_argument("--alias-url", default="https://www.sydomega.com")
    parser.add_argument("--timeout", type=int, default=20)
    args = parser.parse_args()

    results = [
        verify_asset(args.base_url, args.timeout),
        verify_asset(args.alias_url, args.timeout),
    ]
    print(json.dumps({"asset": ASSET_PATH, "expected_bytes": EXPECTED_SIZE, "expected_sha256": EXPECTED_SHA256, "hosts": results}, indent=2))
    if not all(result.get("ok") is True for result in results):
        print("CLOUDFLARE_LFS_MEDIA: FAIL")
        return 1
    print("CLOUDFLARE_LFS_MEDIA: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
