#!/usr/bin/env python3
"""Select the immutable Cloudflare Pages deployment URL for an exact PR commit."""
from __future__ import annotations

import json
import re
import sys
from typing import Any

BOT_LOGIN = "cloudflare-workers-and-pages[bot]"
PREVIEW_URL = re.compile(r"https://[A-Za-z0-9-]+\\.sydomega\\.pages\\.dev")


def select_preview_url(comments: Any, short_sha: str) -> str:
    if not isinstance(comments, list) or not short_sha:
        return ""
    for comment in reversed(comments):
        if not isinstance(comment, dict):
            continue
        user = comment.get("user") or {}
        body = comment.get("body") or ""
        if user.get("login") != BOT_LOGIN or short_sha not in body:
            continue
        urls = PREVIEW_URL.findall(body)
        # Cloudflare's deployment-specific URL is first; its stable branch
        # alias is second and can lag while concurrent commits are deploying.
        return urls[0] if urls else ""
    return ""


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: select_cloudflare_preview_url.py COMMENTS_JSON SHORT_SHA")
    try:
        comments = json.loads(sys.argv[1])
    except json.JSONDecodeError as exc:
        raise SystemExit(f"invalid comments JSON: {exc}") from exc
    print(select_preview_url(comments, sys.argv[2]))
