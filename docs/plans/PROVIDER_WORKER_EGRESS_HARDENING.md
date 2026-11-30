# Provider worker outbound-request hardening

**Classification:** security hardening required before activating registry-backed providers.  
**Source review date:** 2026-11-30.  
**Owner boundary:** the provider worker Edge Function is in the Claude Code ownership lane. This document is a source-backed implementation handoff; it does not change the worker, registry, secrets, or live provider state.

## Finding

Both `supabase/functions/omega-provider-worker/index.ts` and `supabase/functions/omega-knowledge-embedding-worker/index.ts` send authenticated requests to configured provider URLs.

The reviewed source currently has these behaviors:

- The provider worker derives a provider-specific URL/secret name from `provider_key`; the embedding worker reads `OMEGA_EMBEDDING_GATEWAY_URL` and `OMEGA_EMBEDDING_GATEWAY_SECRET`.
- Both require a READY provider row and present server-side credentials; both use a 30-second abort timeout and an idempotency key.
- Neither validates the URL's scheme, host, address class, or embedded credentials before dispatch.
- Neither sets `redirect: 'error'`, so default fetch redirect behavior can forward a request to a redirect target.
- Both read the full response using `await response.text()` / `await r.text()` without a response-byte ceiling before JSON parsing.
- The embedding worker also handles source text and provider response vectors; the unbounded response is particularly relevant because the vector is persisted through the completion RPC.

The 2026-11-20 runtime parity snapshot records both `omega-provider-worker` and `omega-knowledge-embedding-worker` as ACTIVE and verifies their deployed entrypoints matched repository source at that capture time. That snapshot is historical evidence, not a fresh live check for 2026-11-30.

## Why this blocks provider activation

Provider endpoints are configuration-controlled outbound destinations. If an incorrect or malicious endpoint is entered, the worker can become an SSRF-capable service. Redirects can expand the destination after initial validation. An unbounded response can consume memory and processing time.

This is not evidence that an SSRF request has occurred. It is a source-level egress-control gap that must be closed before any provider is marked READY.

## Required implementation

1. **Destination policy**
   - Require HTTPS.
   - Reject URL userinfo, fragments, unsupported ports, and malformed hostnames.
   - Prefer exact provider-host allowlists over arbitrary registry-supplied URLs.
   - Reject loopback, private, link-local, multicast, reserved, and cloud-metadata destinations for both IPv4 and IPv6.
   - Account for DNS resolution and rebinding; string checks against literal IPs alone are insufficient.
   - Do not permit redirects, or revalidate every redirect destination before forwarding credentials.

2. **Request boundary**
   - Set `redirect: 'error'` in both workers unless a separately reviewed redirect policy is implemented.
   - Keep a bounded timeout and cancellation cleanup.
   - Preserve the idempotency key and use a fixed, documented request method/content type.
   - Avoid forwarding caller-controlled headers or credentials.

3. **Response boundary**
   - Stream both workers' responses with strict maximum byte counts before decoding; the embedding vector response needs a size bound derived from the approved maximum dimensions.
   - Require an expected content type or explicitly document allowed provider response types.
   - Parse bounded JSON; do not store unbounded raw response bodies.
   - Sanitize provider error details before persisting them or returning them to callers.

4. **Provider readiness**
   - Keep the existing fail-closed requirement that the registry status is READY and server-side credentials exist.
   - Ensure the owner-controlled READY transition includes an authenticated provider probe and a reviewed endpoint configuration.
   - Do not automatically mark providers READY from the existence of an environment variable.
   - Keep all currently UNCONFIGURED adapters blocked until individually approved and verified.

5. **Regression tests**
   - HTTPS-only and malformed URL cases.
   - Embedded credentials, fragments, unusual ports, localhost and literal private/loopback/link-local IPs.
   - IPv6 and IPv4-mapped IPv6 cases.
   - Hostnames resolving to private addresses and DNS rebinding considerations.
   - Redirect to another host, including a private destination.
   - Oversized response, invalid JSON, unexpected content type, timeout and abort cleanup.
   - Idempotency key preservation and no credential forwarding to unapproved destinations.
   - Non-READY provider, missing URL, and missing secret all remain BLOCKED_PROVIDER.

## Existing comparison source

`supabase/functions/omega-media-worker/index.ts` already demonstrates several useful controls: HTTPS URL parsing, rejection of embedded credentials and selected local-address forms, a 20-second timeout, `redirect: 'error'`, and a 256 KiB response limit. Its hostname checks are not a complete DNS/IP egress policy, so they should not be copied as a complete SSRF solution without the stronger destination controls above.

## Release gates

- Implement and test in the Edge Function owner lane.
- Run focused provider-worker and embedding-worker contract tests and full CI.
- Reconcile deployed source and runtime configuration after approval.
- Verify unauthorized worker requests fail closed.
- Verify a configured test provider against a controlled endpoint and inspect the resulting evidence.
- Only then consider moving one provider from UNCONFIGURED to READY with owner approval.

## Explicit non-actions

No provider URLs or secrets were read. No provider was contacted. No registry row was changed. No secret was set or rotated. No Edge Function was deployed. No production data was modified.
