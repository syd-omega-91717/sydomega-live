# Cloudflare production smoke: bounded retry for transient edge errors

Date: 2026-12-03

## Trigger

The exact-SHA release verification for main commit
`4c0922ba8492d7a48644ffac10ccc5ef6843f8ce` observed the new release manifest
after the Pages deployment began, but one registered page (`analytics.html`,
canonical redirect `/analytics`) returned HTTP 500 during the concurrent
full-estate crawl. The rest of the page checks passed.

## Change

- Retry only transient HTTP statuses (408, 425, 429, 500, 502, 503, 504).
- Use three bounded attempts with 1s then 2s backoff.
- Apply the same retry policy to registered pages, required global assets and
  same-origin references.
- Preserve strict failure for persistent 5xx responses and all other non-200
  statuses.
- Add regression tests proving a transient 500 recovers and a persistent 500
  remains a hard failure.

## Safety

This does not downgrade, skip or relabel a failing page. A route that remains
unavailable after three attempts still fails the release verifier. No page
content, redirect, authorization rule, backend, secret or deployment setting
was changed.

## Verification

The PR must pass the complete smoke-test unit suite and all repository gates.
The merged main SHA must pass the exact-SHA Cloudflare production verifier.
